import mongoose from "mongoose";
const { Schema, model } = mongoose;
export const User = model(
  "User",
  new Schema({
    name: String,
    email: { type: String, unique: true },
    hash: String,
    version: { type: Number, default: 0 },
  }),
);
export const Document = model(
  "Document",
  new Schema(
    {
      nextRoom: String,
      title: String,
      owner: { type: String, index: true },
      room: { type: String, unique: true },
      members: [
        {
          _id: false,
          id: { type: String, index: true },
          email: String,
          name: String,
          role: { type: String, enum: ["editor", "viewer"] },
        },
      ],
    },
    { timestamps: true, optimisticConcurrency: true },
  ),
);
export const Counter = model(
  "Counter",
  new Schema({
    _id: String,
    count: Number,
    expires: { type: Date, expires: 0 },
  }),
);
let connection;
export async function connect() {
  if (!connection || mongoose.connection.readyState === 0) {
    connection = mongoose
      .connect(process.env.MONGODB_URI, {
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
      })
      .catch((error) => {
        connection = null;
        throw error;
      });
  }
  await connection;
}
