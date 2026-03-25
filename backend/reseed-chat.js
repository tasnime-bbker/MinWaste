require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set. Check your .env file.');
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function toConversationId(userA, userB) {
  return userA < userB ? `${userA}__${userB}` : `${userB}__${userA}`;
}

async function ensureUser(id, email, displayName) {
  return prisma.user.upsert({
    where: { id },
    update: {
      displayName,
      email,
    },
    create: {
      id,
      firebaseUid: `legacy-${id}`,
      email,
      displayName,
      badges: [],
    },
  });
}

async function reseedConversation() {
  const userOneId = (process.env.CHAT_USER_ONE_ID || '').trim();
  const userTwoId = (process.env.CHAT_USER_TWO_ID || '').trim();

  if (!userOneId || !userTwoId) {
    throw new Error('CHAT_USER_ONE_ID and CHAT_USER_TWO_ID must be provided as UUID strings.');
  }

  if (userOneId === userTwoId) {
    throw new Error('CHAT_USER_ONE_ID and CHAT_USER_TWO_ID must be different users.');
  }

  await ensureUser(userOneId, `user-${userOneId}@minwaste.local`, 'Local User');
  await ensureUser(userTwoId, `user-${userTwoId}@minwaste.local`, 'User 2');

  await prisma.message.deleteMany({
    where: {
      OR: [
        { senderId: userOneId, receiverId: userTwoId },
        { senderId: userTwoId, receiverId: userOneId },
      ],
    },
  });

  const messages = [
    { senderId: userOneId, receiverId: userTwoId, content: 'Hi! I saw your clothes post. Are the jeans and white hoodie still available?' },
    { senderId: userTwoId, receiverId: userOneId, content: 'Hey 👋 yes, both are still available.' },
    { senderId: userOneId, receiverId: userTwoId, content: 'Nice. What size are they?' },
    { senderId: userTwoId, receiverId: userOneId, content: 'Jeans are size 32, hoodie is M.' },
    { senderId: userOneId, receiverId: userTwoId, content: "Perfect, that matches me. What's your best price if I take both?" },
    { senderId: userTwoId, receiverId: userOneId, content: 'I can do 80 DT for both.' },
    { senderId: userOneId, receiverId: userTwoId, content: 'Sounds good. Can we meet tomorrow afternoon?' },
    { senderId: userTwoId, receiverId: userOneId, content: 'Yes, tomorrow at 4 PM works for me.' },
    { senderId: userOneId, receiverId: userTwoId, content: 'ok see you then' },
  ];

  for (const message of messages) {
    await prisma.message.create({ data: message });
  }

  console.log(`Conversation reseeded for ${toConversationId(userOneId, userTwoId)}.`);
}

reseedConversation()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
