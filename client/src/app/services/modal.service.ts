import { HttpErrorResponse } from '@angular/common/http';
import { Service, signal } from '@angular/core';

export interface DatosModal {
  tipo: 'exito' | 'error' | 'info' | 'confirmar';
  titulo: string;
  mensaje: string;
  textoBoton?: string;
  /** Se ejecuta al cerrar con "Aceptar" (o al confirmar, si es tipo "confirmar") */
  alCerrar?: () => void;
}

/** Reemplaza a alert() y confirm(): muestra un modal global (ver components/modal-global). */
@Service()
export class Modal {
  modalActual = signal<DatosModal | null>(null);

  exito(titulo: string, mensaje: string, alCerrar?: () => void) {
    this.modalActual.set({ tipo: 'exito', titulo, mensaje, alCerrar });
  }

  info(titulo: string, mensaje: string, alCerrar?: () => void) {
    this.modalActual.set({ tipo: 'info', titulo, mensaje, alCerrar });
  }

  error(titulo: string, mensaje: string) {
    this.modalActual.set({ tipo: 'error', titulo, mensaje });
  }

  /** Pide confirmación. alConfirmar solo se ejecuta si el usuario acepta. */
  confirmar(titulo: string, mensaje: string, alConfirmar: () => void, textoBoton = 'Confirmar') {
    this.modalActual.set({ tipo: 'confirmar', titulo, mensaje, textoBoton, alCerrar: alConfirmar });
  }

  /** Arma un mensaje claro a partir de un error HTTP del back. */
  errorHttp(titulo: string, err: HttpErrorResponse) {
    let mensaje = 'Ocurrió un error inesperado. Intentá nuevamente.';

    if (err.status === 0) {
      mensaje = 'No se pudo conectar con el servidor. Revisá tu conexión.';
    } else if (Array.isArray(err.error?.message)) {
      mensaje = err.error.message.join('. ');
    } else if (typeof err.error?.message === 'string') {
      mensaje = err.error.message;
    }

    this.error(titulo, mensaje);
  }

  /** Botón principal: cierra y ejecuta la acción asociada. */
  cerrar() {
    const modal = this.modalActual();
    this.modalActual.set(null);
    modal?.alCerrar?.();
  }

  /** Cancelar / click afuera: cierra SIN ejecutar la acción. */
  descartar() {
    this.modalActual.set(null);
  }
}
