// Voy a armar todo donde llegue y luego lo pruebo en miercoles 24 de junio

// Ahora voy agregar algunos "import" para cada funcion

import './iniciar.env.mjs'
import cookieParser from 'cookie-parser'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import pool from './conexion.bd.mjs'

////////////////////////////////////////
import express from 'express'
import {
    obtenerRegistros,
    obtenerRegistroPorId,
    altoProducto,
    modificarRegistro,
    eliminarRegistro
} from './funciones.mjs'

// "const PUERTO = 3000" el puerto que tenia antes voy a modificarlo un poco

const PUERTO = process.env.PUERTO || 4000
const app = express()

// Agregare un Middleware que se encargara de ejecutar antes de entrar a /admin
/* El "Middleware" lo que hace es algo como que esta "en el medio",
ya que actua como una petición del cliente(REQUEST) y va a responder el servidor que seria el (RESPONSE) */

//Middleware
function comprobarToken(req, res, next) {
    /* Lo que hace es traer el token con la cookie firmada, 
    si no lo trae pasaria a la siguiente funcion del "jwt.verify()",
    que va a verificar el token si es valido o no
    */
    const token = req.signedCookies['token']

    jwt.verify(token, process.env.FIRMA_JWT, (error, payload) => {
        // si el token no es valido, no lo dejaria pasar
        if (error) return res.redirect('/login')
        // Si es valido va dejarlo pasar a la siguiente
        req.usuario = payload
        next()
    })
}


// Tambien voy agregar algunos "app." para las funciones de Token y Cookie

app.use(express.urlencoded({ extended: true }))
app.use(cookieParser(process.env.FIRMA_COOKIE))

////////////////////////////////////////
app.use(express.json())


app.post('/autenticar', async (req, res) => {
    const { usuario, pass } = req.body
    if (!usuario || !pass) {
        return res.redirect('/login?error=vacio')
    }
    try {
        const resultado = await pool.query(
            'SELECT username, password_hash FROM usuarios WHERE username = $1', [usuario]
        )
        if (resultado.rowCount === 0) {
            return res.redirect('/login?error=credenciales')
        }
        const usuarioBD = resultado.rows[0]
        const valido = bcrypt.compareSync(pass, usuarioBD.password_hash)//<-- Esto deberia verificar si la contraseña ingresa de hash del BD
        /* "compareSync(pass, usuarioBD.password_hash)":
        compara una contraseña ingresada por el usuario 
        con un hash que ya está guardado en la base de datos. 
        */
        if (valido) {
            const datosPayload = { usuario: usuarioBD.username }
            jwt.sign(datosPayload, process.env.FIRMA_JWT, { expiresIn: '1h' }, (error, token) => {
                if (error) return res.redirect('/login')

                res.cookie('token', token, {
                    sameSite: 'lax',
                    httpOnly: true,
                    secure: false,
                    signed: true
                })
                return res.redirect('/admin')
            })
        }
        else {
            return res.redirect('/login?error=credenciales')
        }
    }
    catch (error) {
        console.log("Error en el servidor:", error)
        res.sendStatus(404)
    }

})




// //1° el primer GET va ser la ruta que mostrar los datos de Registros.mjs

app.get('/api/v1/registros', obtenerRegistros)//--> '/api/v1/registros' sera una ruta que se va a llamar

// //2° el segundo GET va mostrar los id de los datos de Registros.mjs
// app.get('/api/v1/registros/:id', obtenerRegistroPorId)

// //3° el POST para crear un nuevo registro //<--- podria usar este
// app.post('/api/v1/registros', altoProducto)

// //4° el PUT sirve para modificar un registro que ya existe
// app.put('/api/v1/registros/:id', modificarRegistro)

// //5° el DELETE para eliminar un registro
// app.delete('/api/v1/registros/:id', eliminarRegistro)

// // pero antes de ejecutar hay que importar las funciones de los 5 API

////////////////////////////////////////

// Admin
app.use('/admin', comprobarToken, express.static('./fronts/front-admin'))

// Login
app.use('/login', express.static('./fronts/front-login'))

app.listen(PUERTO)