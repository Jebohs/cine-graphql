# Movie theatre API
## Simple backend API for managing a movie theater's operations
Setup movies, cinema rooms, screening sessions and seat reservations

## Overview
This API uses MongoDB for persistent data storage and Apollo to access the GraphQL endpoint.

It supports relationships between movies, rooms, sessions, reservations and some minor dynamic calculations such as session end times, price and available seating.

It was built as a task for my Spanish university, the implemented methods and variables are thus in Spanish.

### Built with
[![Typescript][ts]][ts-url]
[![NodeJS][node]][node-url]
[![app]][apollo-url]
[![GraphQL][gql]][gql-url]
[![MongoDB][mdb]][mdb-url]

## Getting started
Before running the project, make sure you have:
* Node.js
* Git
* MongoDB Atlas / Docker

<small>You can either create a free account on [MongoDB Atlas](mdb-url) and use a connection URI to access it, or create a local instance of MongoDB using Docker
</small>

### Setup
clone the repository and install the project dependencies: 

```sh
git clone https://github.com/Jebohs/cine-graphql.git
cd cine-graphql
npm install
```
### Configuration
Using the `.env.example` , create your own `.env`
```sh
cp .env.example .env
```
Open the `.env` and configure the database connection info.

**NOTE**: Exclude your `.env` from version control

### Start MongoDB
**Option A: local with Docker**
```sh
docker run -d --name cine-mongo -p 27017:27017 mongo:7
```
Then set this in your `.env`:
```
MONGO_URI=mongodb://localhost:27017/
DB_NAME=cine
```
To stop and start it again later:
```sh
docker stop cine-mongo
docker start cine-mongo
```

**Option B: MongoDB Atlas**
Create a free cluster, add your IP to the access list, and copy the connection string into `MONGO_URI` in your `.env`.

### Launch
Once everything is installed and configured, run 
```sh
npm run dev
```
The API will be available at `http://localhost:3001/`

Using the Apollo Sandbox you can access it through your browser.

## Data model
The application uses 4 main Mongo collections:
* Peliculas: movie information
* Salas: cinema room information
* Sesiones: stores scheduled screenings, links movies and rooms
* Reservas: stores customer information, including seating and status

## Error handling
The main errors that are implemented are the following:
* BAD_USER_INPUT - User introduces an incorrect/inappropriate value
* NOT_FOUND - Missing data
* CONFLICT - Conflicting data, such as cancelling an already cancelled reservation

Internal errors from MongoDB from unexpected errors


## Example for queries and mutations
To fetch data select "Query" from the Apollo Sandbox, to modify data select "Mutations".
Select the arguments you want to change and the fields you wish to query right after the mutation.
### CrearPelicula:
```graphql
{
  "titulo": "Batman: The Dark Knight Returns - Part 1",
  "duracionMin": 76,
  "edadMinima": 12,
  "genero": "Animated Superhero"
}
```
### CrearSala:
```graphql
{
  "nombre": "Sala 1 IMAX",
  "filas": 10,
  "butacasPorFila": 12
}
```
### CrearSesion:
Times must follow the ISO standard , "2026-12-05T18:00:00.000Z" ,
```graphql
{
  "peliculaId": "6b0f1b9cfd1a20a1ddd15c83",
  "salaId": "6b0f1bc0fd1a20a1ddd15c84",
  "inicio": "2026-12-05T18:00:00.000Z",
  "precio": 850
}
```
### Reservar:
`cliente` is a field for the client's email, must be a valid one
```graphql
{
  "sesionId": "6b0f1c0bfd1a20a1ddd15c85",
  "cliente": "reserve@test.com",
  "butacas": [
    {
      "fila": 4,
      "numero": 5
    }
  ]
}
```
### Peliculas:
Lists all movie, includes the fields of: ID, title, minimum age and genre
```graphql
query Query {
  peliculas {
    _id
    titulo
    edadMinima
    genero
  }
}
```

<!-- shields and links-->
[ts]:https://img.shields.io/badge/TypeScript-000000?style=for-the-badge&logo=typescript&logoColor=%233178C6
[ts-url]:https://www.typescriptlang.org/

[node]:https://img.shields.io/badge/Node.js-000000?style=for-the-badge&logo=nodedotjs&logoColor=%235FA04E

[node-url]:https://nodejs.org/en

[gql]:https://img.shields.io/badge/GraphQL-000000?style=for-the-badge&logo=graphql&logoColor=%23E10098
[gql-url]:https://graphql.org/
[mdb]:https://img.shields.io/badge/MongoDB-000000?style=for-the-badge&logo=mongodb&logoColor=%2347A248

[mdb-url]:https://www.mongodb.com/

[app]:https://img.shields.io/badge/Apollo-000000?style=for-the-badge&logo=apollographql&logoColor=%23311C87

[apollo-url]:https://www.apollographql.com/