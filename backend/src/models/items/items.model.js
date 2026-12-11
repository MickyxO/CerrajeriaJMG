class Items {
    constructor(
        IdItem,
        Nombre,
        Descripcion,
        IdCategoria,
        PrecioVenta,
        CostoReferencia = null,
        EsServicio = false,
        StockActual = 0,
        StockMinimo = 2,
        CompatibilidadMarca = null,
        TipoChip = null,
        Frecuencia = null,
        Activo = true,
        ImagenUrl = null,
        CodigoUbicacion = null,
        AlertaStock = false,
        IdItemRefaccion = null,
        CantidadRefaccion = 1,
        CodigoBarras = null
    ) {
        this.IdItem = IdItem;
        this.Nombre = Nombre;
        this.Descripcion = Descripcion;
        this.IdCategoria = IdCategoria;
        this.PrecioVenta = PrecioVenta;
        this.CostoReferencia = CostoReferencia;
        this.EsServicio = EsServicio;
        this.StockActual = StockActual;
        this.StockMinimo = StockMinimo;
        this.CompatibilidadMarca = CompatibilidadMarca;
        this.TipoChip = TipoChip;
        this.Frecuencia = Frecuencia;
        this.Activo = Activo;
        this.ImagenUrl = ImagenUrl;
        this.CodigoUbicacion = CodigoUbicacion;
        this.AlertaStock = AlertaStock;
        this.IdItemRefaccion = IdItemRefaccion;
        this.CantidadRefaccion = CantidadRefaccion;
        this.CodigoBarras = CodigoBarras;
    }
}

module.exports = Items;