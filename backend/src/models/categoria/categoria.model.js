class Categoria {
    constructor(IdCategoria, NombreCategoria, Clasificacion, ImagenUrl = null, Icono = null, ColorIcono = null) {
        this.IdCategoria = IdCategoria;
        this.NombreCategoria = NombreCategoria;
        this.Clasificacion = Clasificacion;
        this.ImagenUrl = ImagenUrl;
        this.Icono = Icono;
        this.ColorIcono = ColorIcono;
    }
}

module.exports = Categoria;