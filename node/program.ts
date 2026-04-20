import cors from "cors";
import express from "express";

import { __CONTROLLER__ } from "./controller";
import { host, port } from "./settings";
import { startScheduler, stopScheduler } from "./scheduler";

/**
 * @description
 * Instância principal da aplicação Express.
 * 
 * Responsável por:
 * - Configurar middlewares globais
 * - Registrar rotas da aplicação
 * - Inicializar o servidor HTTP
 */
const app = express();

/**
 * @description
 * Middlewares globais da aplicação.
 * 
 * Configurações:
 * - express.json(): Permite o parse de requisições com corpo em JSON
 * - express.urlencoded(): Permite o parse de dados enviados via formulário (x-www-form-urlencoded)
 */
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

/**
 * @description
 * Middleware de CORS (Cross-Origin Resource Sharing).
 * 
 * Configuração atual:
 * - Permite requisições de qualquer origem ("*")
 * 
 * Observação:
 * - Em ambiente de produção, recomenda-se restringir as origens permitidas
 *   para aumentar a segurança da aplicação.
 */
app.use(
  cors({
    origin: "*"
  })
);

/**
 * @description
 * Registro das rotas da aplicação.
 * 
 * Delega ao controller principal a responsabilidade de
 * mapear todos os endpoints disponíveis.
 */
__CONTROLLER__(app);

/**
 * @description
 * Inicialização do servidor HTTP.
 * 
 * Parâmetros:
 * - host: Endereço onde o servidor será executado
 * - port: Porta de escuta da aplicação
 * 
 * Comportamento:
 * - Inicia o servidor e exibe no console a URL de acesso
 */
const server = app.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
});

//Inicia o agendador de sincronização (uma vez por hora)
startScheduler();

/**
 * TRATAMENTO DE ENCERRAMENTO (Graceful Shutdown)
 * Escuta sinais do sistema operacional para fechar o app limpando os processos
 */
const shutdown = () => {
  console.log("Encerrando servidor...");
  stopScheduler(); // Para o timer do agendador
  server.close(() => {
    console.log("Servidor HTTP finalizado.");
    process.exit(0);
  });
};

//SIGINT (Ctrl+C no terminal) e SIGTERM (Sinal de parada do Docker/Servidor)
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);