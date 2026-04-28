import express, { Request, Response, NextFunction } from "express";
import fs from "fs/promises"; // Importado para persistência

const app = express();
const PORT = 3000;
const DATA_PATH = "./dados.json";

// Configurações Iniciais 
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.set("view engine", "ejs");
app.set("views", "./src/views");

// Interfaces
interface Aluno {
  id: number;
  nome: string;
  turma: string;
  nota: number;
}

// Funções de Persistência
async function carregarAlunos(): Promise<Aluno[]> {
  try {
    const texto = await fs.readFile(DATA_PATH, "utf-8");
    return JSON.parse(texto) as Aluno[];
  } catch (error) {
    await fs.writeFile(DATA_PATH, "[]");
    return [];
  }
}

async function salvarAlunos(alunos: Aluno[]): Promise<void> {
  const texto = JSON.stringify(alunos, null, 2);
  await fs.writeFile(DATA_PATH, texto);
}

// Middleware de Logger 
app.use((req: Request, res: Response, next: NextFunction) => {
  const agora = new Date().toLocaleTimeString();
  console.log(`[${agora}] ${req.method} ${req.url}`);
  next();
});

// Middleware de Validação 
function validarCampos(camposObrigatorios: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const erros: string[] = [];
    for (const campo of camposObrigatorios) {
      if (!req.body[campo] && req.body[campo] !== 0) {
        erros.push(`Campo '${campo}' é obrigatório`);
      }
    }
    if (erros.length > 0) {
      res.status(400).json({ sucesso: false, erros });
      return;
    }
    next();
  };
}

// SEÇÃO DE LIVROS
const livros = [
  { id: 1, titulo: "Exemplo", autor: "Autor", ano: 2024, genero: "TI", disponivel: true }
];

app.get("/pagina/livros", (req, res) => {
  res.render("livros", { livros, query: req.query });
});

app.post("/livros/cadastrar", (req: Request, res: Response) => {
  const { titulo, autor, ano, genero, disponivel } = req.body;
  if (!titulo || !autor || !ano) return res.redirect("/pagina/cadastrar?erro=dados");
  
  const novoLivro = {
    id: livros.length + 1,
    titulo,
    autor,
    ano: Number(ano),
    genero,
    disponivel: disponivel === "on"
  };
  livros.push(novoLivro);
  res.redirect("/pagina/livros?sucesso=true");
});

// SEÇÃO DE ALUNOS 

// Rota de Página (EJS) usando os dados do JSON
app.get("/pagina/alunos", async (req: Request, res: Response) => {
  const alunos = await carregarAlunos();
  res.render("alunos", { alunos });
});

// GET /alunos -> API 
app.get("/alunos", async (req: Request, res: Response) => {
  try {
    const alunos = await carregarAlunos();
    res.json(alunos);
  } catch (e) {
    res.status(500).send("Erro");
  }
});

// GET /alunos/:id -> API
app.get("/alunos/:id", async (req: Request, res: Response) => {
  try {
    const alunos = await carregarAlunos();
    const aluno = alunos.find(a => a.id === Number(req.params.id));
    aluno ? res.json(aluno) : res.status(404).json({ erro: "Não encontrado" });
  } catch (e) {
    res.status(500).send("Erro");
  }
});

// POST /alunos -> API 
app.post("/alunos", validarCampos(["nome", "turma", "nota"]), async (req: Request, res: Response) => {
  try {
    const { nome, turma, nota } = req.body;
    const alunos = await carregarAlunos();
    
    const novoAluno: Aluno = { 
      id: Date.now(), // ID único
      nome, 
      turma, 
      nota: Number(nota) 
    };

    alunos.push(novoAluno);
    await salvarAlunos(alunos);
    res.status(201).json(novoAluno);
  } catch (e) {
    res.status(500).json({ erro: "Erro ao salvar" });
  }
});

// DELETE /alunos/:id -> API 
app.delete("/alunos/:id", async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    let alunos = await carregarAlunos();
    const index = alunos.findIndex(a => a.id === id);

    if (index === -1) return res.status(404).json({ erro: "Não encontrado" });

    alunos.splice(index, 1);
    await salvarAlunos(alunos);
    res.json({ mensagem: "Removido" });
  } catch (e) {
    res.status(500).send("Erro");
  }
});

// Rota raiz
app.get("/", (req: Request, res: Response) => {
  res.send("Servidor Ativo com API e Páginas!");
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});