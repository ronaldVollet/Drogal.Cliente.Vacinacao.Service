import cors from "cors";
import express from "express";

import { __CONTROLLER__ } from "./controller";
import { host, port } from "./settings";

const app = express();

/**
 * Middlewares globais
 */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: "*"
  })
);

/**
 * Registro das rotas
 */
__CONTROLLER__(app);

/**
 * Inicialização do servidor
 */
app.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
});