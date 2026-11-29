import type { ObjectId } from "mongodb";

// fields which are missing will be calculated, they do not need to be stored,
// for example the movie end time can be done with inicio + duracion min.

export type EstadoSesionT = "programada" | "cancelada";
export type EstadoReservaT = "confirmada" | "cancelada";

export type PeliculaT = {
        _id?: ObjectId,
        titulo: string,
        duracionMin: number,
        edadMinima: number,
        genero: string
    }

export type SalaT = {
        _id?: ObjectId,
        nombre: string,
        filas: number,
        butacasPorFila: number,
    }

export type SesionT = {
        _id?: ObjectId,
        peliculaId: ObjectId,
        salaId: ObjectId,
        inicio: string,
        precio: number,
        estado: EstadoSesionT,
    }

export type ButacaT = {
        fila: number,
        numero: number
    }

export type ReservaT = {
        _id?: ObjectId,
        sesionId: ObjectId,
        cliente: string,
        butacas: ButacaT[],
        importe: number,
        estado: EstadoReservaT,
        creadaEn: string
    }