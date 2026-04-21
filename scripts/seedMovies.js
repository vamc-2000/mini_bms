import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "../.env") });

const showSchema = new mongoose.Schema({
  date: String,
  time: String,
});

const theatreSchema = new mongoose.Schema({
  name: String,
  capacity: Number,
  seats: [String],
  shows: [showSchema],
});

const movieSchema = new mongoose.Schema({
  title: String,
  image: String,
  description: String,
  industry: String,
  trailer: String,
  theatres: [theatreSchema],
});

const Movie = mongoose.models.Movie || mongoose.model("Movie", movieSchema);

// Helpers
const generateSeats = () => {
  const s = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 1; c <= 10; c++) s.push(`${String.fromCharCode(65 + r)}${c}`);
  }
  return s;
};

const getNext7Days = () => {
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split("T")[0]);
  }
  return dates;
};

const showTimes = ["9:00 AM", "12:00 PM", "3:00 PM", "6:00 PM", "9:00 PM", "12:00 AM"];

async function seed() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not defined in .env");

    await mongoose.connect(uri);
    console.log("Connected to MongoDB Atlas ✅");

    await Movie.deleteMany();

    const movieData = [
      {
        title: "Pushpa 2: The Rule",
        industry: "Tollywood",
        image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsQIEB9hii5syqmGI4CKb6N1KRlUYFtV4WyA&s",
        description: "The clash continues between Pushpa Raj and Bhanwar Singh Shekhawat.",
        trailer: "https://www.w3schools.com/html/mov_bbb.mp4",
      },
      {
        title: "Kalki 2898 AD",
        industry: "Tollywood",
        image: "https://images.indianexpress.com/2024/07/kalki-bo-16072024.jpg?w=1200",
        description: "A modern-day avatar of Vishnu descended to protect the world.",
        trailer: "https://www.w3schools.com/html/movie.mp4",
      },
      {
        title: "Stree 2",
        industry: "Bollywood",
        image: "https://akm-img-a-in.tosshub.com/indiatoday/images/story/202408/stree-2-review-150343674-16x9_0.jpg?VersionId=_eoSldg8TaAByx9zIWXGCNYhddW9Ur5j&size=690:388",
        description: "The town of Chanderi is being haunted again by a headless entity.",
        trailer: "https://www.w3schools.com/html/mov_bbb.mp4",
      },
      {
        title: "Deadpool & Wolverine",
        industry: "Hollywood",
        image: "https://i.pinimg.com/736x/20/6b/0e/206b0ebe85d0a31fb25d1fc82e41f7c5.jpg",
        description: "Deadpool joins Wolverine on a mission that will change everything.",
        trailer: "https://www.w3schools.com/html/movie.mp4",
      },
      {
        title: "Leo",
        industry: "Kollywood",
        image: "https://upload.wikimedia.org/wikipedia/en/7/75/Leo_%282023_Indian_film%29.jpg",
        description: "A mild-mannered cafe owner's secret identity is threatened.",
        trailer: "https://www.w3schools.com/html/mov_bbb.mp4",
      },
    ];

    const dates = getNext7Days();
    const seats = generateSeats();

    const finalizedMovies = movieData.map(m => {
      const shows = [];
      dates.forEach(date => {
        showTimes.forEach(time => {
          shows.push({ date, time });
        });
      });

      return {
        ...m,
        theatres: [
          { name: "PVR Cinemas - Screen 1", capacity: 100, seats, shows },
          { name: "INOX - Gold Class", capacity: 100, seats, shows }
        ]
      };
    });

    await Movie.insertMany(finalizedMovies);
    console.log("🔥 Movies Seeded for Next 7 Days (6 Shows Daily) Successfully!");
    process.exit();
  } catch (error) {
    console.log("Error Seeding:", error);
    process.exit(1);
  }
}

seed();