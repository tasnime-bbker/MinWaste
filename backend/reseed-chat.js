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

async function reseedConversation() {
  const rawUserOneId = Number(process.env.CHAT_USER_ONE_ID ?? 1);
  const rawUserTwoId = Number(process.env.CHAT_USER_TWO_ID ?? 2);

  if (!Number.isInteger(rawUserOneId) || !Number.isInteger(rawUserTwoId)) {
    throw new Error('CHAT_USER_ONE_ID and CHAT_USER_TWO_ID must be valid integers.');
  }

  if (rawUserOneId === rawUserTwoId) {
    throw new Error('CHAT_USER_ONE_ID and CHAT_USER_TWO_ID must be different users.');
  }

  const participantOneId = Math.min(rawUserOneId, rawUserTwoId);
  const participantTwoId = Math.max(rawUserOneId, rawUserTwoId);

  const ensureUser = async (id, fallbackDisplayName) =>
    prisma.user.upsert({
      where: { id },
      update: {},
      create: {
        id,
        email: `user${id}@minwaste.local`,
        displayName: fallbackDisplayName,
        badges: [],
      },
    });

  await ensureUser(rawUserOneId, rawUserOneId === 1 ? 'Local User' : `User ${rawUserOneId}`);
  await ensureUser(rawUserTwoId, rawUserTwoId === 2 ? 'User 2' : `User ${rawUserTwoId}`);

  const existingConversation = await prisma.conversation.findUnique({
    where: {
      participantOneId_participantTwoId: {
        participantOneId,
        participantTwoId,
      },
    },
    select: {
      id: true,
    },
  });

  if (existingConversation) {
    await prisma.privateMessage.deleteMany({ where: { conversationId: existingConversation.id } });
    await prisma.conversation.delete({ where: { id: existingConversation.id } });
  }

  // Create fresh conversation
  const conv = await prisma.conversation.create({
    data: {
      participantOneId,
      participantTwoId,
    },
  });

  // Insert messages with proper UTF-8
  const messages = [
    { senderId: 1, text: "Hi! I saw your clothes post. Are the jeans and white hoodie still available?" },
    { senderId: 2, text: "Hey 👋 yes, both are still available." },
    { senderId: 1, text: "Nice. What size are they?" },
    { senderId: 2, text: "Jeans are size 32, hoodie is M." },
    { senderId: 1, text: "Perfect, that matches me. What's your best price if I take both?" },
    { senderId: 2, text: "I can do 80 DT for both." },
    { senderId: 1, text: "Sounds good. Can we meet tomorrow afternoon?" },
    { senderId: 2, text: "Yes, tomorrow at 4 PM works for me." },
    { senderId: 1, text: "ok see you then" },
  ];

  for (const msg of messages) {
    await prisma.privateMessage.create({
      data: {
        conversationId: conv.id,
        senderId: msg.senderId,
        text: msg.text,
      },
    });
  }

  console.log(
    `Conversation reseeded for users ${rawUserOneId} and ${rawUserTwoId}. New conversation id: ${conv.id}`,
  );
  await prisma.$disconnect();
}

reseedConversation().catch(console.error);
