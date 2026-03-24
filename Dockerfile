# Etapa 1: Build da aplicação
FROM node:20-alpine AS build

# Define o diretório de trabalho
WORKDIR /app

# Copia os arquivos de dependências
COPY package*.json ./

# Copia o banco para a raiz
COPY database*.sqlite ./

# Instala as dependências
RUN yarn install

# Copia o restante da aplicação
COPY . .

# Compila a aplicação, se necessário (ex: para TypeScript ou build React)
RUN yarn build

# Etapa 2: Execução com PM2
FROM node:20-alpine

# Instala o PM2 globalmente
RUN yarn global add pm2

# Define o diretório de trabalho
WORKDIR /app

# Copia os arquivos da etapa de build
COPY --from=build /app /app

# Expõe a porta usada pela aplicação (ex: 3002)
EXPOSE 3002

# Comando padrão: iniciar a aplicação com PM2
CMD ["pm2-runtime", "ecosystem.config.js"]