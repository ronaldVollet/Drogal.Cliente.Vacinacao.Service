import { Express, NextFunction, Request, Response } from "express";
import __SERVICES__ from "./services";

/**
 * Middleware de autenticação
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
 * Controller
 */
export const __CONTROLLER__ = (app:Express) => {

  app.post(`/acesso/login`, async (req: Request, res: Response): Promise<void> => {

    try {

      const token = await __SERVICES__.authentication.login(req.body);

      if (!token){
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

  app.post(`/vacinacao/gravarvacinacao`, authMiddleware, async (req: Request, res: Response): Promise<void> => {

    try {

      const status = await __SERVICES__.caterpillar.salvarDadosVacinacao(req.body);

      if(!status){
        res.status(500).send();
      }

      res.status(200).send();
      
      return;

    } catch (error: any) {
      res.status(501).json({ error: error.message });
      return;
    }

  });

};