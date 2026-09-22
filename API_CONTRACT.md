# Contrato de API — UTFPR Lab Guard

## Situação atual

O front-end ainda não consome uma API HTTP: ele usa `inMemoryLabRepository`, um adaptador local com dados em memória. Este documento define o contrato REST que deve substituir esse adaptador quando o backend estiver disponível.

Base URL sugerida: `/api`

Todas as respostas usam `application/json`. Os endpoints protegidos devem receber a identidade do usuário autenticado pelo mecanismo de autenticação adotado (por exemplo, token Bearer); o backend é responsável por registrar esse usuário no histórico.

## Tipos compartilhados

### Laboratório

```json
{
  "id": 1,
  "name": "LABINFO 01",
  "block": "Bloco C",
  "subnet": "192.168.10.0/24",
  "status": "liberado"
}
```

| Campo | Tipo | Obrigatório | Regras |
| --- | --- | --- | --- |
| `id` | number | resposta | Identificador único do laboratório. |
| `name` | string | sim | Nome único, não vazio. |
| `block` | string | sim | Bloco/localização, não vazio. |
| `subnet` | string | sim | Rede IPv4 em notação CIDR, por exemplo `192.168.10.0/24`; deve ser única. |
| `status` | string | sim | Apenas `liberado` ou `bloqueado`. |

### Histórico

```json
{
  "user": "professor.isaac",
  "lab": "LABINFO 01",
  "action": "Liberou Internet",
  "time": "2026-09-21T14:32:00.000Z"
}
```

> A interface atual exibe `time` como texto. Para a API, recomenda-se enviar uma data ISO 8601 e formatá-la no front-end.

### Métricas

```json
{
  "total": 4,
  "blocked": 1,
  "open": 3
}
```

## Endpoints

### `GET /api/labs`

Lista todos os laboratórios. É usado ao carregar o painel e depois de qualquer alteração.

**Resposta — `200 OK`**

```json
[
  {
    "id": 1,
    "name": "LABINFO 01",
    "block": "Bloco C",
    "subnet": "192.168.10.0/24",
    "status": "liberado"
  }
]
```

### `POST /api/labs`

Cria um laboratório. É usado pelo formulário “Novo laboratório”.

**Corpo da requisição**

```json
{
  "name": "LABINFO 05",
  "block": "Bloco C",
  "subnet": "192.168.50.0/24",
  "status": "liberado"
}
```

**Resposta — `201 Created`**

```json
{
  "id": 5,
  "name": "LABINFO 05",
  "block": "Bloco C",
  "subnet": "192.168.50.0/24",
  "status": "liberado"
}
```

**Erros**

| Status | Quando ocorre |
| --- | --- |
| `400 Bad Request` | Campos ausentes, status inválido ou sub-rede fora do formato CIDR IPv4. |
| `409 Conflict` | Já existe laboratório com o mesmo `name` ou `subnet`. |

### `PATCH /api/labs/:id/status`

Altera o acesso à Internet de um laboratório. O backend deve aplicar/remover a regra no firewall e salvar o evento no histórico antes de responder com sucesso.

**Corpo da requisição**

```json
{
  "status": "bloqueado"
}
```

**Resposta — `200 OK`**

```json
{
  "id": 1,
  "name": "LABINFO 01",
  "block": "Bloco C",
  "subnet": "192.168.10.0/24",
  "status": "bloqueado"
}
```

**Erros**

| Status | Quando ocorre |
| --- | --- |
| `400 Bad Request` | `status` é diferente de `liberado` e `bloqueado`. |
| `404 Not Found` | Laboratório inexistente. |
| `502 Bad Gateway` | O firewall/servidor remoto não pôde aplicar a alteração. |

### `GET /api/history`

Lista o histórico do sistema, do evento mais recente para o mais antigo. É usado pela tela de Histórico.

**Resposta — `200 OK`**

```json
[
  {
    "user": "professor.isaac",
    "lab": "LABINFO 01",
    "action": "Bloqueou Internet",
    "time": "2026-09-21T14:32:00.000Z"
  }
]
```

## Carregamento inicial sugerido

Para reproduzir o comportamento atual, o front deve executar em paralelo:

```text
GET /api/labs
GET /api/history
```

As métricas podem ser calculadas no cliente a partir da lista de laboratórios, como acontece hoje. Caso a API precise fornecer esse dado diretamente, pode-se adicionar `GET /api/metrics` retornando o contrato de **Métricas** acima.

## Formato padrão de erro

Para que o front possa exibir as mensagens de falha de forma consistente, respostas de erro devem seguir este formato:

```json
{
  "message": "Já existe um laboratório com esta sub-rede.",
  "code": "LAB_SUBNET_ALREADY_EXISTS"
}
```
