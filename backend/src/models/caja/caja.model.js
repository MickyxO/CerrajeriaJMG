class Caja {
    constructor(
        IdCaja,
        FechaApertura,
        HoraApertura,
        MontoInicial,
        MontoActual,
        Estado,
        UsuarioApertura,
        MontoFinal = null,
        HoraCierre = null,
        UsuarioCierre = null,
        Diferencia = 0,
        UsuarioAperturaNombre = null,
        UsuarioCierreNombre = null,
        CierreAutomatico = false
    ) {
        this.IdCaja = IdCaja;
        this.FechaApertura = FechaApertura;
        this.HoraApertura = HoraApertura;
        this.MontoInicial = MontoInicial;
        this.MontoActual = MontoActual;
        this.Estado = Estado;
        this.UsuarioApertura = UsuarioApertura;
        this.MontoFinal = MontoFinal;
        this.HoraCierre = HoraCierre;
        this.UsuarioCierre = UsuarioCierre;
        this.Diferencia = Diferencia;
        this.UsuarioAperturaNombre = UsuarioAperturaNombre;
        this.UsuarioCierreNombre = UsuarioCierreNombre;
        this.CierreAutomatico = Boolean(CierreAutomatico);
    }
}

class MovimientoCaja {
    constructor(IdMovimiento, IdCaja, Monto, MetodoPago, Concepto, FechaHora, IdUsuario, Tipo = 'SALIDA') {
        this.IdMovimiento = IdMovimiento;
        this.IdCaja = IdCaja;
        this.Monto = Monto;
        this.MetodoPago = MetodoPago;
        this.Concepto = Concepto;
        this.FechaHora = FechaHora;
        this.IdUsuario = IdUsuario;
        this.Tipo = Tipo;
    }
}

module.exports = { Caja, MovimientoCaja };