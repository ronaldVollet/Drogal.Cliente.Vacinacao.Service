import cors from "cors";
import express from "express";

import { __CONTROLLER__ } from "./controller";
import { host, port } from "./settings";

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
app.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
});