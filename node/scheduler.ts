import __SERVICES__ from "./services";

let timer: NodeJS.Timeout | null = null;

/**
 * Inicia o agendador de sincronização automática.
 * O ciclo é projetado para rodar sempre no início de cada hora cheia (ex: 13:00, 14:00).
 */
export function startScheduler() {
  if (timer) return;

  const run = async () => {
    try {
      console.log("Sincronização automática:", new Date().toLocaleTimeString());
      await __SERVICES__.caterpillar.sincronizar("");
    } catch (err: any) {
      console.error("Erro na Sincronização:", err.message);
    } finally {
        /**
       * LÓGICA DE AGENDAMENTO PARA HORA CHEIA:
       * 1. (60 * 60 * 1000) = 3.600.000 ms (Total de 1 hora).
       * 2. now.getTime() % 3.600.000 = Descobre quantos ms já se passaram desde o início da hora atual.
       * 3. Total da Hora - Tempo que já passou = Tempo exato que falta para a próxima virada de hora.
       */
      const now = new Date();
      const ms = (60 * 60 * 1000) - (now.getTime() % (60 * 60 * 1000));

      timer = setTimeout(run, ms + 1000); //+1s de margem de segurança
    }
  };

  run();
}

export function stopScheduler() {
  timer = timer ? (clearTimeout(timer), null) : null;
}