const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  // Connect using the same mongoose instance the app models use
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
}, 60000); // generous timeout for first-time binary download

// Wipe all collections between tests so each test starts with a clean slate
afterEach(async () => {
  const { collections } = mongoose.connection;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
}, 30000);
