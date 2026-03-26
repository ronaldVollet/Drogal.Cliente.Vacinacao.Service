import { Express, NextFunction, Request, Response } from "express";
import __SERVICES__ from "./services";

/**
 * @description
 * Middleware responsável por validar a presença do token de autenticação
 * no header da requisição.
 * 
 * Regras:
 * - Verifica se o header "Authorization" foi enviado
 * - Extrai o token no formato "Bearer <token>"
 * - Retorna 401 caso o token esteja ausente ou inválido
 * - Permite seguir para o próximo middleware/controller caso válido
 * 
 * @param req Objeto da requisição HTTP
 * @param res Objeto da resposta HTTP
 * @param next Função para continuar o fluxo da aplicação
 */
export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {

  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    res.status(401).json({ error: "Authorization header missing" });
    return;
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    res.status(401).json({ error: "Token missing" });
    return;
  }

  next();
};

/**
 * @description
 * Controller principal da aplicação responsável por registrar as rotas
 * relacionadas à autenticação e vacinação.
 * 
 * Rotas disponíveis:
 * 
 * - POST /acesso/login
 *   Realiza autenticação do usuário e retorna um token JWT.
 * 
 * - GET /vacinacao/dadosvacina
 *   Retorna a lista de dados de vacinação.
 *   Requer autenticação.
 * 
 * - GET /vacinacao/farmaceuticos
 *   Retorna a lista de farmacêuticos cadastrados.
 *   Requer autenticação.
 * 
 * - POST /vacinacao/gravarvacinacao
 *   Salva ou atualiza dados de vacinação.
 *   Requer autenticação.
 * 
 * @param app Instância do Express para registro das rotas
 */
export const __CONTROLLER__ = (app: Express) => {

  /**
   * @description
   * Endpoint responsável por autenticar o usuário.
   * 
   * Entrada:
   * - Body contendo credenciais (usuário e senha)
   * 
   * Saída:
   * - Token de autenticação em caso de sucesso
   * - 401 caso credenciais inválidas
   * - 500 em caso de erro interno
   */
  app.post(`/acesso/login`, async (req: Request, res: Response): Promise<void> => {

    try {

      const token = await __SERVICES__.authentication.login(req.body);

      if (!token) {
        res.status(401).json("Usuário e/ou senha inválidos!");
        return;
      }

      res.json(token);
      return;

    } catch (error: any) {
      res.status(500).json("Falha ao completar solicitação");
      return;
    }

  });

  /**
   * @description
   * Endpoint responsável por autenticar o usuário.
   * 
   * Entrada:
   * - Body contendo credenciais (usuário e senha)
   * 
   * Saída:
   * - Token de autenticação em caso de sucesso
   * - 401 caso credenciais inválidas
   * - 500 em caso de erro interno
   */
  app.post(`/vacinacao/logincaterpillar`, async (req: Request, res: Response): Promise<void> => {

    try {

      const token = await __SERVICES__.authentication.loginCaterpillar(req.body);

      if (!token) {
        res.status(401).json("Usuário e/ou senha inválidos!");
        return;
      }

      res.json(token);
      return;

    } catch (error: any) {
      res.status(500).json("Falha ao completar solicitação");
      return;
    }

  });

  /**
   * @description
   * Endpoint responsável por retornar os dados de vacinação.
   * 
   * Requer:
   * - Header Authorization com token válido
   * 
   * Saída:
   * - Lista de registros de vacinação
   * - 500 em caso de erro
   */
  app.get(`/vacinacao/dadosvacina`, authMiddleware, async (req: Request, res: Response): Promise<void> => {

    try {
      const result = await __SERVICES__.caterpillar.dadosvacina();
      res.json(result);
      return;
    } catch (error: any) {
      res.status(500).json({ error: error.message });
      return;
    }

  });

  /**
   * @description
   * Endpoint responsável por listar farmacêuticos cadastrados.
   * 
   * Requer:
   * - Header Authorization com token válido
   * 
   * Saída:
   * - Lista de farmacêuticos
   * - 500 em caso de erro
   */
  app.get(`/vacinacao/farmaceuticos`, authMiddleware, async (req: Request, res: Response): Promise<void> => {

    try {
      const result = await __SERVICES__.caterpillar.farmaceuticos();
      res.json(result);
      return;
    } catch (error: any) {
      res.status(500).json({ error: error.message });
      return;
    }

  });

  /**
   * @description
   * Endpoint responsável por salvar ou atualizar dados de vacinação.
   * 
   * Requer:
   * - Header Authorization com token válido
   * - Body contendo os dados de vacinação
   * 
   * Regras:
   * - Retorna 200 em caso de sucesso
   * - Retorna 500 caso não consiga salvar
   * - Retorna 501 em caso de erro inesperado
   */
  app.post(`/vacinacao/gravarvacinacao`, authMiddleware, async (req: Request, res: Response): Promise<void> => {

    try {

      const status = await __SERVICES__.caterpillar.salvarDadosVacinacao(req.body);

      if (!status) {
        res.status(500).send();
      }

      res.status(200).send();

      return;

    } catch (error: any) {
      res.status(501).json({ error: error.message });
      return;
    }

  });

  /**
   * @description
   * Endpoint responsável por disponibilizar o relatório de vacinação via HTTP.
   *
   * Método: POST
   * Rota: `/vacinacao/relatoriovacinacao`
   *
   * Fluxo:
   * - A requisição passa pelo `authMiddleware`, garantindo que apenas usuários autenticados acessem o recurso
   * - Chama o serviço `caterpillar.relatorioVacinacao` para obter os dados do relatório
   * - Retorna os dados em formato JSON com status 200 em caso de sucesso
   *
   * Tratamento de erro:
   * - Em caso de falha, retorna status 501 com a mensagem de erro
   *
   * @param {Request} req - Objeto da requisição HTTP
   * @param {Response} res - Objeto da resposta HTTP
   *
   * @returns {Promise<void>}
   * Não retorna valor diretamente, apenas responde via `res`
   */
  app.post(`/vacinacao/relatoriovacinacao`, authMiddleware, async (req: Request, res: Response): Promise<void> => {
    try {
      const report = await __SERVICES__.caterpillar.relatorioVacinacao();
      res.json(report);
      return;
    } catch (error: any) {
      res.status(501).json({ error: error.message });
      return;
    }
  });

};