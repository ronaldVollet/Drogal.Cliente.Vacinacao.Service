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
      const report = await __SERVICES__.caterpillar.relatorioVacinacao(req.body);
      res.json(report);
      return;
    } catch (error: any) {
      res.status(501).json({ error: error.message });
      return;
    }
  });

  /**
   * @route POST /vacinacao/sincronizar
   *
   * @description
   * Endpoint responsável por sincronizar os dados de vacinação armazenados localmente
   * com o serviço externo (Caterpillar).
   *
   * Fluxo:
   * 1. Valida autenticação via `authMiddleware`.
   * 2. Obtém o token JWT a partir do header `Authorization`.
   * 3. Executa o serviço de sincronização.
   * 4. Retorna o status da operação com base no resultado.
   *
   * @middleware authMiddleware
   * Middleware responsável por validar o token de autenticação da requisição.
   *
   * @headers
   * Authorization: Bearer {token}
   *
   * @response 200
   * Sincronização realizada com sucesso.
   *
   * @response 400
   * Falha na sincronização (retorno negativo do serviço).
   *
   * @response 501
   * Erro interno durante o processamento da requisição.
   * Retorna um objeto contendo a mensagem de erro.
   *
   * @example Request
   * POST /vacinacao/sincronizar
   * Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   *
   * @example Response (Erro)
   * {
   *   "error": "Descrição do erro"
   * }
   *
   * @remarks
   * - O endpoint não retorna corpo em caso de sucesso ou falha (200/400).
   * - A lógica de sincronização é delegada ao serviço `caterpillar.sincronizar`.
   * - O status HTTP é definido com base no retorno booleano do serviço.
   *
   * @warning
   * - Não há validação explícita da existência do header `Authorization`.
   * - Retorna status 501 para erros, o que pode não ser o mais adequado (ideal: 500).
   */
  app.post(`/vacinacao/sincronizar`, authMiddleware, async (req: Request, res: Response): Promise<void> => {

    try {

      const authorization = req.headers.authorization;
      const status = await __SERVICES__.caterpillar.sincronizar(authorization);
 
      if (!status) {
       res.status(500).json({ sucesso: false, mensagem: "Erro interno na sincronização." });
       return;
    }

      res.status(200).json(status);
      return;

    }
    catch (error: any) {

      res.status(501).json({ error: error.message });
      return;

    }
  });

    /**
   * @description Endpoint (GET) para disparar a sincronização da base de dados local.
   * * Este controller atua como orquestrador da requisição:
   * 1. Valida a autenticação através do 'authMiddleware'.
   * 2. Invoca o serviço de sincronização Caterpillar.
   * 3. Retorna o objeto 'statusGeral' (200 OK) caso o serviço responda, permitindo que o 
   * front-end identifique sucessos parciais ou totais.
   * 4. Trata falhas críticas (500) ou respostas inválidas (400).
   * * @param {Request} req - Objeto da requisição Express.
   * @param {Response} res - Objeto de resposta Express.
   * @returns {Promise<void>}
   */
  app.get(`/vacinacao/atualizar-base-local`, authMiddleware, async (req: Request, res: Response): Promise<void> => {
    
    try {

      const result = await __SERVICES__.caterpillar.atualizarDadosBaseLocal();
      
      if (result) {
        res.status(200).json(result);
      } else {
        res.status(400).json({ error: "Falha ao atualizar base local ou dados inválidos." });
      }
      
      return;
    } catch (error: any) {
      res.status(500).json({ error: error.message });
      return;
    }

  });

  /**
   * @description
   * Endpoint responsável por retornar a data da última sincronização.
   * 
   * Saída:
   * - 500 em caso de erro
   */
  app.get(`/vacinacao/data-ultima-sincronizacao`, authMiddleware, async (req: Request, res: Response): Promise<void> => {
    
    try {
      const result = await __SERVICES__.caterpillar.dataUltimaSincronizacao();
      res.json(result);
      return;
    } catch (error: any) {
      res.status(500).json({ error: error.message });
      return;
    }

  });

};