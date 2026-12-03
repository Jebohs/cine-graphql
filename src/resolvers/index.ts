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
                    extensions: {code:  "BAD_USER_INPUT" }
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
        crearPelicula: async (_:unknown , args: {titulo:string,duracionMin:number,edadMinima:number,genero:string})=>{
            const collection = getPeliculasCollection();

            if(!args.titulo.trim() || !args.genero.trim()) {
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
                titulo: args.titulo.trim(),
                duracionMin: args.duracionMin,
                edadMinima: args.edadMinima,
                genero: args.genero
            }
            try {
                const insertada = await collection.insertOne(nuevaPelicula);

                const nuevaPeliConId = await collection.findOne({
                _id: insertada.insertedId
            });
                return nuevaPeliConId;
            }   catch (error: any) {
                if (error.code !== 11000){ //MongoDB code for duplicates
                    throw error;
                }
                else throw new GraphQLError("Esta pelicula ya existe",{
                    extensions: {code : "CONFLICT"}
                })
            }
        },

        crearSala: async (_:unknown , args: {nombre:string,filas:number,butacasPorFila:number})=>{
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
                throw new GraphQLError("Numero de butacas por fila debe ser un entero mayor que 0",{
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            const salaNew:SalaT = {
                nombre : args.nombre.trim(),
                filas: args.filas,
                butacasPorFila: args.butacasPorFila
            }

            const insertada = await collection.insertOne(salaNew);
            const nuevaSalaConId = await collection.findOne({
                _id: insertada.insertedId
            })

            return nuevaSalaConId;
        },

        crearSesion: async (_:unknown, args: {peliculaId:string,salaId:string,inicio:string,precio:number}) =>{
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

        cancelarSesion: async (_:unknown, args: {id: string}) =>{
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

        reservar: async (_:unknown, args: {sesionId: string, cliente: string, butacas: ButacaT[]}) =>{
            const collection = getReservasCollection();

            const sesionId = checkId(args.sesionId);
            const sesion = await checkSesionExiste(sesionId);

            const asientos:string[] = args.butacas.map(butaca => `F${butaca.fila}-${butaca.numero}`); // creates an array for the seating "F1-3"

            const cliente = args.cliente.trim().toLowerCase(); //normalize email in case it was stored incorrectly
            if (!cliente.includes("@")) {
                throw new GraphQLError("Email no valido",{
                    extensions: {code: "BAD_USER_INPUT"} 
                });
            }

            if (sesion.estado !== "programada" || new Date(sesion.inicio) <= new Date()) {
                throw new GraphQLError("No se puede reservar en una sesion que no esta programada o que ya ha comenzado", {
                    extensions: {code: "CONFLICT"}
                })
            }

            if (args.butacas.length < 1 || args.butacas.length > 6) {
                throw new GraphQLError("Solo se puede reservar entre 1 y 6 butacas",{
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            if(new Set(asientos).size !== asientos.length){
                throw new GraphQLError("Hay butacas repetidas",{
                    extensions: {code: "BAD_USER_INPUT"}
                })
            }

            const sala = await checkSalaExiste(sesion.salaId);

            for(const b of args.butacas){
                if(!Number.isInteger(b.fila) || !Number.isInteger(b.numero) || b.fila < 1 || b.fila > sala.filas || b.numero < 1 || b.numero > sala.butacasPorFila){
                    throw new GraphQLError("Butaca o fila no valida",{
                        extensions: {code: "BAD_USER_INPUT"}
                    })
                }
            }

            const reservas = await collection.find({sesionId, estado: "confirmada"}).toArray();
            for (const res of reservas){
                for(const but of res.butacas) {
                    if(asientos.includes(`F${but.fila}-${but.numero}`)) {
                        throw new GraphQLError(`La butaca F${but.fila}-${but.numero} ya esta ocupada`,{
                            extensions: {code: "CONFLICT"}
                        })
                    }
                }
            }

            const reservasPorCliente = await collection.find({
                sesionId,
                cliente,
                estado: "confirmada"
            }).toArray();

            let butacasCliente = 0;
            for(const reserva of reservasPorCliente){
                butacasCliente += reserva.butacas.length;
            }

            if(butacasCliente + args.butacas.length > 10) {
                throw new GraphQLError("El cliente no puede tener mas de 10 butacas",{
                    extensions: {code: "CONFLICT"}
                })
            }

            let importe = sesion.precio * args.butacas.length;
            if(args.butacas.length >= 4){
                importe = Math.floor(importe * 90/100) //rounded down
            }

            const nuevaReserva: ReservaT = {
                sesionId,
                cliente,
                butacas: args.butacas,
                importe,
                estado: "confirmada",
                creadaEn: new Date().toISOString()
            }
            const resultado = await collection.insertOne(nuevaReserva);

            return {
                ...nuevaReserva,
                _id: resultado.insertedId
            };

        },

        cancelarReserva: async (_:unknown, args: {id: string}) =>{
            const collection = getReservasCollection();
            const id = checkId(args.id);
            const reserva = await collection.findOne({_id: id});
            if(!reserva){
                throw new GraphQLError("Reserva no existe",{
                    extensions: {code: "NOT_FOUND"}
                })
            }
            if(reserva.estado === "cancelada"){
                throw new GraphQLError("Reserva ya esta cancelada",{
                    extensions: {code: "CONFLICT"}
                })
            }

            const sesion = checkSesionExiste(reserva.sesionId);
            if(new Date((await sesion).inicio).getTime() - Date.now() < 60 * 60000){ //60 minutes * 60 000 ms
                throw new GraphQLError("Solo se puede cancelar la reserva cuando queda mas de 1 hora", {
                    extensions: {code: "CONFLICT"}
                })
            }
            
            await collection.updateOne({_id:id}, {$set: {estado: "cancelada"}})

            return await collection.findOne({_id:id})
        },
    },

    Sala: {
        aforo: (parent: SalaT) => {
            return parent.filas * parent.butacasPorFila
        }
    },

    Pelicula: {
        sesiones: async (parent: PeliculaT)=>{
            const collection = getSesionesCollection();

            return await collection.find({peliculaId: parent._id!}).sort({ inicio:1 }).toArray()
        }
    },
    Sesion: {
        pelicula: async (parent: SesionT) =>{
            return await checkPeliculaExiste(parent.peliculaId)
        },
        sala: async(parent: SesionT) =>{
            return await checkSalaExiste(parent.salaId)
        },
        fin: async(parent: SesionT) =>{
            const pelicula = await checkPeliculaExiste(parent.peliculaId);
            return calcularFin(parent.inicio, pelicula.duracionMin).toISOString()
        },

        butacasLibres: async(parent: SesionT) =>{
            const sala = await checkSalaExiste(parent.salaId);
            const collection = getReservasCollection();

            const reservas = await collection.find({
                sesionId: parent._id!,
                estado:"confirmada"
            }).toArray();

            let ocupadas = 0;
            for(const reserva of reservas){
                ocupadas += reserva.butacas.length;
            }
            return sala.filas * sala.butacasPorFila - ocupadas;
        },

        ocupadas: async(parent: SesionT) =>{ 
            const collection = getReservasCollection();
            const reservas = await collection.find({
                sesionId: parent._id!,
                estado:"confirmada"
            }).toArray();
                
            const butacasOcupadas: ButacaT[] = [];

            for(const reserva of reservas){
                butacasOcupadas.push(...reserva.butacas);
            }
            return butacasOcupadas;
        }
    },
        //todo butacasOcupadas
    Reserva: {
        sesion: async(parent: ReservaT) =>{
            return await checkSesionExiste(parent.sesionId);
        }
    }
}