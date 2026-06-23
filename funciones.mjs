import { response } from "express"

import registros from "./Registro.mjs" // hay que importa el archivo Registro.mjs para que traiga los datos

//voy a crear las 5 funciones para cada API, y lo importamos al "index.mjs"


//1° funcion para app.get('/api/v1/registros') que muestre los datos de "Registro.mjs"
export function obtenerRegistros(req, res) {
    res.json(registros.datos) //devuelve los datos en formato json
}

//2° funcion para obtener registro por Id,  va a app.get('/api/v1/registros/:id')
export function obtenerRegistroPorId(req, res) {
    const id_registro = Number(req.params.id)// verifica si es un numero

    // Despues hay que filtrar
    const RegistroFiltrado = registros.datos.filter((registros) => {
        return id_registro === Number(registros.id) //--> esto confirma si es verdadero o falso
    })
    // esto verifica si hay productos
    if (RegistroFiltrado.length > 0) {
        res.json(RegistroFiltrado)
    }
    else {
        const respuesta = {
            mensaje: "No se encuentra el registro solicitado"
        }
        res.status(404).json(respuesta)
    }

}

//3° funcion para crear un nuevo registro,  va a app.post('/api/v1/registros')
export function altoProducto(req, res) {
    const nuevoRegistro = req.body
    const proximoId = Number(registros.datos.ultimo_id) + 1 // esta funcion sirve para crear un nueva id

    nuevoRegistro.id = proximoId
    registros.ultimo_id = proximoId // esto actualiza el ultimo id

    registros.datos.push(nuevoRegistro)
    const respuesta = {
        mensaje: "Producto dado de alta"
    }
    res.json(respuesta)

}

//4° funcion para modificar un registro que solo si ya exite, va a app.put('/api/v1/registros/:id')
export function modificarRegistro(req, res) {
    const id_registro = Number(req.params.id)
    const productoModificar = req.body

    registros.datos.forEach((registro, indice) => {
        if (id_registro === Number(registro.id)) {
            productoModificar.id = id_registro
            registros.datos[indice] = productoModificar
        }
    })
    const respuesta = {
        mensaje: "Producto ya modificado con id" + id_registro
    }
    res.json(respuesta)
}

//5° la funcion para eliminar un registro que existe, va a app.delete('/api/v1/registros/:id')
export function eliminarRegistro(req, res) {

    //genera un filtro
    const id_registro = Number(req.params.id)

    const registrosFiltrados = registros.datos.filter((registros) => {
        return id_registro !== Number(registros.id)
    })
    registros.datos.length = 0
    registros.datos.push(...registrosFiltrados) // esto actualiza

    const respuesta = {
        mensaje: 'Producto eliminado'
    }
    res.json(respuesta)
}

