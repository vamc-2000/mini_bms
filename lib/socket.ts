"use client";

import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export const getSocket = () => {
  if (!socket && typeof window !== "undefined") {
    socket = io({
      // The socket server is on the same host/port in our custom server setup
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socket.on("connect", () => {
      console.log("📡 Connected to Socket Server");
    });

    socket.on("disconnect", () => {
      console.log("📡 Disconnected from Socket Server");
    });
  }
  return socket;
};
