// Interfaz de AW2 casi listo para el final

// Ahora voy agregar algunos "import" para cada funcion que es lo que va aser cada una

import './iniciar.env.mjs' /*<-- Esto sirve para que se ejecute el archivo "iniciar.env.mjs", 
ya que el archivo va a traer las variables del .env (mejor lo explico con mis palabras)*/

import cookieParser from 'cookie-parser' // Para ver la cookie firmada cuando entre en front-admin, con f12 andas en Application y me fijo en Cookies si muestra el token con su firma
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import pool from './conexion.bd.mjs' // Importa la conexion de conexion.bd.mjs para la consulta de la base de datos

////////////////////////////////////////
import express from 'express'
import {
    obtenerRegistros,
    obtenerRegistroPorId,
    altoProducto,
    modificarRegistro,
    eliminarRegistro
} from './funciones.mjs'

// "const PUERTO = 3000" la de llamarlo antes, ahora hice los cambios para llamar 

const PUERTO = process.env.PUERTO || 4000
const app = express()

// Agregue Middleware que se va encargar de ejecutar antes de que entre al /admin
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


// Tambien voy agregar algunas "app." para las funciones de Token y Cookie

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

// El primer app.get va ser la ruta que mostrar los datos de Registros.mjs

//armando la funcion de cerrar sesion
// Cerrar sesión: limpia la cookie firmada y redirige al login
app.get('/cerrar-sesion', (req, res) => {
    res.clearCookie('token', {
        signed: true,
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    })

    return res.redirect('/login')
})
/*algo pasaba que no andaba la funcion,
pero encontre el problema, fue que no estaba llamando la funcion al boton cerrar sesion que esta en index.html*/

app.get('/api/v1/registros', obtenerRegistros)//--> '/api/v1/registros' sera una ruta que se va a llamar

// El segundo app.get va mostrar las imagenes del dato Registros.mjs

// Archivos estáticos de imágenes para que muestre en el front-admin
app.use('/imagen', express.static('./imagen'))//--> este es una ruta para llamar las imagenes que mostrar en el front-admin

// Admin
app.use('/admin', comprobarToken, express.static('./fronts/front-admin'))

// Login
app.use('/login', express.static('./fronts/front-login'))

app.listen(PUERTO)