import { ObjectId } from "mongodb";
import {GraphQLError } from "graphql";

import {
    getPeliculasCollection,
    getSalasCollection,
    getSesionesCollection,
    getReservasCollection
} from "../config/db.js"

import type {
    PeliculaT, SalaT, SesionT, ButacaT, ReservaT
} from "../models/types.js"

const checkPeliculaExiste = async (peliculaId: ObjectId) =>{
    const collection = getPeliculasCollection();
    const pelicula = await collection.findOne({_id: peliculaId});

    if(!pelicula){
        throw new GraphQLError("Pelicula no existe",{
            extensions: {code: "NOT_FOUND"}
        })
    }
    return pelicula;
}

const checkSalaExiste = async (salaId: ObjectId) =>{
    const collection = getSalasCollection();
    const sala = await collection.findOne({_id: salaId});

    if(!sala){
        throw new GraphQLError("Sala no existe",{
            extensions: {code: "NOT_FOUND"}
        })
    }
    return sala;
}

const checkSesionExiste = async (SesionId: ObjectId) =>{
    const collection = getSesionesCollection();
    const Sesion = await collection.findOne({_id: SesionId});

    if(!Sesion){
        throw new GraphQLError("Sesion no existe",{
            extensions: {code: "NOT_FOUND"}
        })
    }
    return Sesion;
}

const calcularFin = (inicio: string, duracionMin: number) => {
    return new Date(new Date(inicio).getTime() + (duracionMin + 15) * 60000);
    //15 is cleaning time between sessions
}
//todo add CheckID to other resolvers
const checkId = (id: string) => {
    if(!ObjectId.isValid(id)){
        throw new GraphQLError("ID no es valido", {
            extensions: {code: "BAD_USER_INPUT"}
        })
    }
    return new ObjectId(id);
}

export const resolvers = {
    Query:{
        peliculas: async (_: unknown , args:{ genero?:string}) => {
            const collection = getPeliculasCollection();

            if(args.genero){
                return await collection.find ({genero : args.genero}).toArray();
            }

            return await collection.find().toArray();
        },

        pelicula: async (_: unknown, args: {id: string}) =>{
            const id = checkId(args.id);
            const collection = getPeliculasCollection();

            return collection.findOne({_id : id});
        },

        // These filters are optional
        sesiones: async (_:unknown, args: {peliculaId?: string, desde?: string, hasta?:string ,pagina?:number ,limite?:number}) => {
            const collection = getSesionesCollection();
            const {peliculaId} = args
            const {desde} = args
            const {hasta} = args;
            const {pagina = 1} = args;
            const {limite = 10} = args; //default values

            if (pagina < 1 || limite < 1 || limite> 50){
                throw new GraphQLError("Paginas no validas",{
                    extensions: {code:  "BAD_UDER_INPUT" }
                });
            }
            const filter: any = {};
            if(peliculaId){
                if (!ObjectId.isValid(peliculaId)) {
                    throw new GraphQLError("ID de pelicula no valido", {extensions: {code : "BAD_USER_INPUT"}})
                }
                filter.peliculaId = new ObjectId(peliculaId);
            }
            if(desde){
                filter.inicio = {$gte:desde}; //greater than equal
            }
            if(hasta){
                filter.inicio = {...filter.inicio, $lte: hasta}; //less than equal
            }

            const totalElementos = await collection.countDocuments(filter); 
            const totalPaginas = Math.ceil(totalElementos/ limite);

            const datos = await collection.find(filter).sort({inicio: 1}).skip((pagina-1)*limite).limit(limite).toArray();

            return {datos , pagina, limite, totalElementos, totalPaginas}
        },

        sesion: async (_: unknown, args: {id: string}) =>{
            const id = checkId(args.id);
            const collection = getSesionesCollection();

            return await collection.findOne({_id: id});
        },

        reservasCliente: async (_:unknown , args: {cliente:string}) =>{
            const collection = getReservasCollection();
            return await collection.find({
                cliente: args.cliente.toLowerCase()
            }).toArray();
        }
    },

    Mutation:{
        crearPelicula: async (_id:unknown , args: {titulo:string,duracionMin:number,edadMinima:number,genero:string})=>{
            const collection = getPeliculasCollection();

            if(!args.titulo || !args.genero) {
                throw new GraphQLError("Titulo o genero son obligatorios", {
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            if(!Number.isInteger(args.duracionMin) || args.duracionMin <= 0){
                throw new GraphQLError("duracion minima debe ser un entero y mayor de 0", {
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            const edad = args.edadMinima;
            if(edad !== 0 && edad !== 7 && edad !== 12 &&  edad !== 16  && edad !== 18){
                throw new GraphQLError("La edad minima debe ser uno de estos valores: {0,7,12,16,18}",{
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            const nuevaPelicula:PeliculaT ={
                titulo: args.titulo,
                duracionMin: args.duracionMin,
                edadMinima: args.edadMinima,
                genero: args.genero
            }

            const insertada = await collection.insertOne(nuevaPelicula);

            const nuevaPeliConId = await collection.findOne({
                _id: insertada.insertedId
            });

            return nuevaPeliConId;
        },

        crearSala: async (_id:unknown , args: {nombre:string,filas:number,butacasPorFila:number})=>{
            const collection = getSalasCollection();

            if (!args.nombre){
                throw new GraphQLError("Nombre de sala es obligatorio",{
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            if(!Number.isInteger(args.filas) || args.filas <= 0){
                throw new GraphQLError("Numero de filas debe ser un entero mayor de 0", {
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            if(!Number.isInteger(args.butacasPorFila) || args.butacasPorFila <= 0){
                throw new GraphQLError("Nombre de sala es obligatorio",{
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            const salaNew:SalaT = {
                nombre : args.nombre,
                filas: args.filas,
                butacasPorFila: args.butacasPorFila
            }

            const insertada = await collection.insertOne(salaNew);
            const nuevaSalaConId = await collection.findOne({
                _id: insertada.insertedId
            })

            return nuevaSalaConId;
        },

        crearSesion: async (_id:unknown, args: {peliculaId:string,salaId:string,inicio:string,precio:number}) =>{
            const collection = getSesionesCollection();
            const peliculaId = checkId(args.peliculaId);
            const salaId = checkId(args.salaId); //function checks validity of id, converts it to ObjectID instead of string.

            const inicio = new Date(args.inicio);

            if(inicio.getTime() <= Date.now()){
                throw new GraphQLError("No se puede crear una sesion en el pasado",{
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            if(!Number.isInteger(args.precio) || args.precio <= 0 ){
                throw new GraphQLError("precio debe ser un entero mayor de 0", {
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }
            
            const pelicula = await checkPeliculaExiste(peliculaId);
            await checkSalaExiste(salaId);

            const fin = calcularFin(inicio.toISOString(), pelicula.duracionMin);

            const sesionSala = await collection.find({
                salaId, estado:"programada"
            }).toArray()

            for (const s of sesionSala){
                const peliculaActual = await checkPeliculaExiste(s.peliculaId);
                const final = calcularFin(s.inicio, peliculaActual.duracionMin);

                if(new Date(s.inicio) < fin && final > inicio) {
                    throw new GraphQLError("La sala ya esta programada para esa hora",{
                        extensions: {code:"CONFLICT"}
                    });
                }
            }

            const nuevaSesion: SesionT = {
                peliculaId,
                salaId,
                inicio: inicio.toISOString(),
                precio: args.precio,
                estado: "programada"
            }

            const insertada = await collection.insertOne(nuevaSesion);
            
            const nuevaSesionConId = await collection.findOne({
                _id: insertada.insertedId
            });
            return nuevaSesionConId;
        },

        cancelarSesion: async (_id:unknown, args: {id: string}) =>{
            const collection = getSesionesCollection();
            const id = checkId(args.id);
            const sesion = await checkSesionExiste(id);
            
            if(sesion.estado === "cancelada"){
                throw new GraphQLError("La sesion ya fue cancelada", {
                    extensions:{code: "CONFLICT"}
                })
            }   

            await collection.updateOne({_id: id}, { $set: {estado: "cancelada"} })

            const reservas = getReservasCollection(); //cancel all related reservations
            await reservas.updateMany(
                { sesionId: id, estado: "confirmada"},{ $set: {estado: "cancelada"} }
            )

            return {...sesion , estado: "cancelada"}
        },

        reservar: async (_id:unknown, args: {}) =>{
            
        },

        cancelarReserva: async (_id:unknown, args: {}) =>{

        },
    },

    //todo RESOLVERS FOR OTHER FIELDS
    Sala: {
        aforo: (parent: SalaT) => {
            return parent.filas * parent.butacasPorFila
        }
    }
}