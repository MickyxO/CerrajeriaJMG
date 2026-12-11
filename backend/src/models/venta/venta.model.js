class Venta {
    constructor(
        IdVenta,
        FechaVenta = null,
        IdUsuario,
        NombreCliente = 'Mostrador',
        Total,
        MetodoPago = 'Efectivo',
        Notas = null,
        Subtotal = null,
        MontoIva = null,
        Estado = 'COMPLETADA',
        FechaAnulacion = null,
        MotivoAnulacion = null,
        IdUsuarioAnulacion = null,
        Ajuste = 0,
        MotivoAjuste = null
    ) {
        this.IdVenta = IdVenta;
        this.FechaVenta = FechaVenta;
        this.IdUsuario = IdUsuario;
        this.NombreCliente = NombreCliente;
        this.Total = Total;
        this.MetodoPago = MetodoPago;
        this.Notas = Notas;
        this.Subtotal = Subtotal;
        this.MontoIva = MontoIva;
        this.Estado = Estado;
        this.FechaAnulacion = FechaAnulacion;
        this.MotivoAnulacion = MotivoAnulacion;
        this.IdUsuarioAnulacion = IdUsuarioAnulacion;
        this.Ajuste = Ajuste;
        this.MotivoAjuste = MotivoAjuste;
    }
}

class DetalleVenta {
    constructor(
        IdDetalleVenta,
        IdVenta,
        IdItem,
        Cantidad,
        PrecioUnitario,
        Subtotal
    ) {
        this.IdDetalleVenta = IdDetalleVenta;
        this.IdVenta = IdVenta;
        this.IdItem = IdItem;
        this.Cantidad = Cantidad;
        this.PrecioUnitario = PrecioUnitario;
        this.Subtotal = Subtotal;
    }
}

module.exports = { Venta, DetalleVenta };


