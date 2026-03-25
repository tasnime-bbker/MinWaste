require('dotenv').config();
const { Client } = require('pg');

async function migrateLegacyData() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set. Check your .env file.');
  }

  const client = new Client({ connectionString });
  await client.connect();

  try {
    await client.query('BEGIN');

    await client.query('CREATE EXTENSION IF NOT EXISTS pgcrypto;');

    const hasLegacyUsers = await client.query(`
      SELECT to_regclass('public.users') IS NOT NULL AS exists;
    `);

    if (!hasLegacyUsers.rows[0]?.exists) {
      console.log('No legacy tables detected (public.users not found). Nothing to migrate.');
      await client.query('COMMIT');
      return;
    }

    const hasNewUsers = await client.query('SELECT COUNT(*)::int AS count FROM "User";');
    if ((hasNewUsers.rows[0]?.count ?? 0) > 0) {
      console.log('New schema already contains data in "User". Skipping migration to avoid duplicates.');
      await client.query('COMMIT');
      return;
    }

    await client.query(`
      CREATE TEMP TABLE legacy_user_map (
        old_id INTEGER PRIMARY KEY,
        new_id UUID NOT NULL
      ) ON COMMIT DROP;
    `);

    await client.query(`
      INSERT INTO legacy_user_map (old_id, new_id)
      SELECT id, ('00000000-0000-0000-0000-' || LPAD(id::text, 12, '0'))::uuid
      FROM users;
    `);

    await client.query(`
      INSERT INTO "User" (
        id,
        "firebaseUid",
        email,
        "displayName",
        phone,
        role,
        points,
        badges,
        "fraudScore",
        "createdAt",
        "deletedAt",
        status
      )
      SELECT
        um.new_id::text,
        'legacy-' || u.id::text,
        u.email,
        NULLIF(u.display_name, ''),
        u.phone,
        CASE
          WHEN LOWER(COALESCE(u.role::text, 'user')) = 'admin' THEN 'ADMIN'::"Role"
          ELSE 'USER'::"Role"
        END,
        COALESCE(u.points, 0),
        to_json(COALESCE(u.badges, ARRAY[]::text[]))::jsonb,
        COALESCE((u.fraud_score)::double precision, 0),
        u.created_at,
        NULL,
        'ACTIVE'::"UserStatus"
      FROM users u
      JOIN legacy_user_map um ON um.old_id = u.id;
    `);

    const hasLegacyAnnonce = await client.query(`
      SELECT to_regclass('public.annonce') IS NOT NULL AS exists;
    `);

    if (hasLegacyAnnonce.rows[0]?.exists) {
      await client.query(`
        CREATE TEMP TABLE legacy_item_map (
          old_id INTEGER PRIMARY KEY,
          new_id UUID NOT NULL
        ) ON COMMIT DROP;
      `);

      await client.query(`
        INSERT INTO legacy_item_map (old_id, new_id)
        SELECT id, ('00000000-0000-0000-0001-' || LPAD(id::text, 12, '0'))::uuid
        FROM annonce;
      `);

      await client.query(`
        INSERT INTO "Item" (
          id,
          "ownerId",
          title,
          description,
          category,
          photos,
          "locationLat",
          "locationLng",
          "locationAddr",
          status,
          "fraudScore",
          "createdAt",
          "expiresAt",
          quantity,
          "priceType",
          "priceValue"
        )
        SELECT
          im.new_id::text,
          um.new_id::text,
          COALESCE(NULLIF(a.title, ''), 'Untitled item'),
          COALESCE(a.description, ''),
          COALESCE(a.category, 'Uncategorized'),
          to_json(COALESCE(a.photos, ARRAY[]::text[]))::jsonb,
          COALESCE((a.location ->> 'lat')::double precision, 0),
          COALESCE((a.location ->> 'lng')::double precision, 0),
          COALESCE(a.location ->> 'addr', ''),
          CASE
            WHEN LOWER(COALESCE(a.status::text, 'pending')) = 'expired' THEN 'EXPIRED'::"ItemStatus"
            WHEN LOWER(COALESCE(a.status::text, 'pending')) = 'unavailable' THEN 'UNAVAILABLE'::"ItemStatus"
            ELSE 'ACTIVE'::"ItemStatus"
          END,
          COALESCE((a.fraud_score)::double precision, 0),
          a.created_at,
          a.expires_at,
          COALESCE(a.quantity, 1),
          CASE
            WHEN LOWER(COALESCE(a.price_type::text, 'free')) = 'unit' THEN 'UNIT'::"PriceType"
            WHEN LOWER(COALESCE(a.price_type::text, 'free')) = 'bulk' THEN 'BULK'::"PriceType"
            ELSE 'FREE'::"PriceType"
          END,
          COALESCE(a.price_amount, 0)::numeric(9, 3)
        FROM annonce a
        JOIN legacy_user_map um ON um.old_id = a.owner_id
        JOIN legacy_item_map im ON im.old_id = a.id;
      `);
    }

    const hasLegacyConversations = await client.query(`
      SELECT to_regclass('public.conversations') IS NOT NULL AS exists;
    `);
    const hasLegacyMessages = await client.query(`
      SELECT to_regclass('public.private_messages') IS NOT NULL AS exists;
    `);

    if (hasLegacyConversations.rows[0]?.exists && hasLegacyMessages.rows[0]?.exists) {
      await client.query(`
        INSERT INTO "Message" (
          id,
          "senderId",
          "receiverId",
          content,
          "createdAt"
        )
        SELECT
          gen_random_uuid()::text,
          sender_um.new_id::text,
          receiver_um.new_id::text,
          pm.text,
          pm.created_at
        FROM private_messages pm
        JOIN conversations c ON c.id = pm.conversation_id
        JOIN legacy_user_map sender_um ON sender_um.old_id = pm.sender_id
        JOIN legacy_user_map receiver_um
          ON receiver_um.old_id = CASE
            WHEN pm.sender_id = c.participant_one_id THEN c.participant_two_id
            ELSE c.participant_one_id
          END;
      `);
    }

    await client.query('COMMIT');
    console.log('Legacy data migration completed successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

migrateLegacyData().catch((error) => {
  console.error('Legacy migration failed:', error);
  process.exit(1);
});
