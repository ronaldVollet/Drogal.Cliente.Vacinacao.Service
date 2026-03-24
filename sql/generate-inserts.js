"use strict";

/**
 * @file generate-inserts.js
 * @description
 * Script responsável por:
 *  - Ler todos os arquivos JSON dentro do diretório /seed
 *  - Converter os dados em comandos SQL (INSERT)
 *  - Gerar um arquivo .sql para cada JSON
 *
 * Convenções:
 *  - O nome da tabela será o nome do arquivo JSON
 *    Ex: vacinacoes.json -> tabela: vacinacoes
 *  - Cada arquivo JSON deve conter um array de objetos
 */

const fs = require("fs");
const path = require("path");

/**
 * Diretórios de entrada e saída
 */
const SEED_DIR = path.join(__dirname, "seed");
const OUTPUT_DIR = path.join(__dirname, "scripts");

/**
 * Garante que o diretório de saída exista
 */
const ensureOutputDirectory = () => {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
};

/**
 * Escapa valores para uso seguro em SQL
 *
 * Regras:
 *  - null/undefined -> NULL
 *  - boolean -> 1 ou 0
 *  - number -> valor numérico
 *  - string -> aspas simples com escape
 *
 * @param {*} value
 * @returns {string}
 */
const escapeValue = (value) => {
  if (value === null || value === undefined) {
    return "NULL";
  }

  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }

  if (typeof value === "number") {
    return value;
  }

  return `'${String(value).replace(/'/g, "''")}'`;
};

/**
 * Gera comandos INSERT para um conjunto de dados
 *
 * @param {string} tableName
 * @param {Array<Object>} data
 * @returns {string[]}
 */
const generateInserts = (tableName, data) =>
  data.map((item) => {
    const columns = Object.keys(item).join(", ");
    const values = Object.values(item)
      .map(escapeValue)
      .join(", ");

    return `INSERT INTO ${tableName} (${columns}) VALUES (${values});`;
  });

/**
 * Processa um arquivo JSON individual
 *
 * @param {string} fileName
 */
const processFile = (fileName) => {
  const filePath = path.join(SEED_DIR, fileName);
  const tableName = path.basename(fileName, ".json");

  try {
    const fileContent = fs.readFileSync(filePath, "utf-8");
    const parsedData = JSON.parse(fileContent);

    if (!Array.isArray(parsedData)) {
      throw new Error("O conteúdo do JSON deve ser um array de objetos.");
    }

    const inserts = generateInserts(tableName, parsedData);

    const outputFilePath = path.join(OUTPUT_DIR, `${tableName}.sql`);
    fs.writeFileSync(outputFilePath, inserts.join("\n"), "utf-8");

    console.log(`Arquivo processado com sucesso: ${fileName}`);
  } catch (error) {
    console.error(`Erro ao processar o arquivo ${fileName}: ${error.message}`);
  }
};

/**
 * Função principal
 */
const main = () => {
  try {
    ensureOutputDirectory();

    if (!fs.existsSync(SEED_DIR)) {
      throw new Error("Diretório /seed não encontrado.");
    }

    const files = fs
      .readdirSync(SEED_DIR)
      .filter((file) => file.endsWith(".json"));

    if (files.length === 0) {
      console.warn("Nenhum arquivo JSON encontrado no diretório /seed.");
      return;
    }

    files.forEach(processFile);
  } catch (error) {
    console.error("Erro na execução do script:", error.message);
  }
};

/**
 * Execução
 */
main();