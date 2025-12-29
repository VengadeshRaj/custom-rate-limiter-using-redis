import express from "express";
import { rateLimiter } from "./rateLimiter";
import "dotenv/config";

const app = express();

app.use(rateLimiter);

app.get('/', (_, res:any) => {
  res.send('You are within limit');
});

app.listen(8080, () => console.log('Server is up and running...'));