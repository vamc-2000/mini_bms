import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = 3000;
const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(handler);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.on("connection", (socket) => {
    console.log("🔌 User connected:", socket.id);

    socket.on("seatLocked", (data) => {
      // Broadcast to all other clients
      socket.broadcast.emit("seatLockedUpdate", data);
    });

    socket.on("seatBooked", (data) => {
      // Broadcast to all clients
      io.emit("seatBookedUpdate", data);
    });

    socket.on("disconnect", () => {
      console.log("🔌 User disconnected");
    });
  });

  httpServer.listen(port, () => {
    console.log(`> 🚀 Ready on http://${hostname}:${port}`);
    console.log(`> 📡 Socket.io initialized`);
  });
});
