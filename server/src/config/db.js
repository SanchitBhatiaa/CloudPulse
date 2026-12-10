import mongoose from 'mongoose';

/**
 * Establishes a Mongoose connection to MongoDB.
 * @param {string} uri - MongoDB connection string
 * @returns {Promise<typeof mongoose>}
 */
export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
}

/**
 * Cleanly closes the active Mongoose connection.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}
