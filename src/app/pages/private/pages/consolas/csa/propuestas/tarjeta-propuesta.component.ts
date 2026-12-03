import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PropuestasRepo, type Propuesta } from '../../datos/propuestas.repo';
import type { ProyectoDelCsa } from '../../nucleo/cartera';
import type { ErrorConsola } from '../../nucleo/errores';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { SelectorResponsableComponent } from '../../compartido/selector-responsable/selector-responsable.component';
import { ROLES_RESPONSABLE, buscarResponsable } from '../../compartido/form-actividad/actividad.logica';
import { ResponsablesService } from '../../compartido/responsables.service';
import { DetalleActividadComponent } from '../../compartido/detalle-actividad/detalle-actividad.component';
import {
  AVISO_INCOMPLETA,
  banderas,
  cambiosDePropuesta,
  camposOriginal,
  esDeConversacion,
  estaCompleta,
  faltantes,
  formDePropuesta,
  tipoDeFlag,
  validarParaAceptar,
  validarParaGuardar,
  type Cartera,
  type FormPropuesta,
  type OpcionInstancia,
} from './propuestas.logica';

function errorLocal(mensaje: string): ErrorConsola {
  return { tipo: 'validacion', titulo: 'Falta un dato', mensaje };
}

/**
 * Una actividad propuesta por Claude: se corrige, se guarda y se acepta o
 * descarta. Solo cambia por las funciones de la base; nada es optimista.
 */
@Component({
  selector: 'app-tarjeta-propuesta',
  imports: [FormsModule, AvisoErrorComponent, SelectorResponsableComponent, DetalleActividadComponent],
  templateUrl: './tarjeta-propuesta.component.html',
  styleUrl: './tarjeta-propuesta.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TarjetaPropuestaComponent {
  private readonly repo = inject(PropuestasRepo);
  private readonly responsables = inject(ResponsablesService);

  readonly propuesta = input.required<Propuesta>();
  readonly editable = input(false);
  /** Instancias de la semana en curso del CSA para "Ligar a la rutina". */
  readonly instancias = input<OpcionInstancia[]>([]);
  readonly etiquetaInstancia = input<(id: string | null) => string>(id => id ?? '');
  readonly cartera = input<Cartera>({ proyectos: [], clientes: [] });
  readonly esPrueba = input(false);

  readonly cambio = output<void>();

  protected readonly roles = ROLES_RESPONSABLE;
  protected form: FormPropuesta = formDePropuesta({} as Propuesta);
  /** Persona registrada: solo se usa al aceptar (p_responsable_id). */
  protected readonly responsableId = signal<string | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly descartando = signal(false);
  protected motivo = '';
  protected readonly verOriginal = signal(false);

  protected readonly banderas = computed(() => banderas(this.propuesta().flags, this.propuesta().detalle));
  /** Notas de Claude, tal como llegaron (no cambian al editar). */
  protected readonly notas = computed(() => (this.propuesta().flags ?? []).map(texto => ({ texto, tipo: tipoDeFlag(texto) })));
  protected readonly avisoIncompleta = AVISO_INCOMPLETA;
  protected readonly editandoDetalle = signal(false);
  /** Dictado en vivo y ya ligado a su nota: el chip "Acordado en vivo". */
  protected readonly acordadoEnVivo = computed(() => esDeConversacion(this.propuesta()) && !!this.propuesta().documento_id);
  /** La cita de la nota; sin nota de reunión no hay cita que mostrar. */
  protected readonly cita = computed(() => (this.propuesta().documento_id ? this.propuesta().cita : null));

  /** Lo que falta en el formulario tal como está ahora (se recalcula al escribir). */
  protected falta() {
    return faltantes(this.form);
  }

  protected completa(): boolean {
    return estaCompleta(this.form);
  }

  /** "Dueño por definir" (o sin rol): los nombres de la nota junto al rol, para elegir. */
  protected mostrarNombresDeLaNota(): boolean {
    const nombres = this.propuesta().responsable_nombre;
    return !!nombres && this.editable() && (this.banderas().dueno || !this.form.responsableRol);
  }

  protected readonly opcionesInstancia = computed(() => {
    const lista = this.instancias();
    const actual = this.propuesta().instancia_id;
    if (!actual || lista.some(o => o.id === actual)) return lista;
    return [...lista, { id: actual, etiqueta: this.etiquetaInstancia()(actual) }];
  });

  protected readonly opcionesProyecto = computed<ProyectoDelCsa[]>(() => {
    const lista = this.cartera().proyectos;
    const p = this.propuesta();
    if (!p.proyecto_id || lista.some(x => x.proyectoId === p.proyecto_id)) return lista;
    return [...lista, { proyectoId: p.proyecto_id, proyectoNombre: 'Proyecto fuera de tu cartera', clienteNombre: p.cliente_nombre }];
  });

  protected readonly opcionesCliente = computed(() => {
    const lista = this.cartera().clientes;
    const actual = this.propuesta().cliente_nombre;
    return actual && !lista.includes(actual) ? [...lista, actual] : lista;
  });

  protected readonly original = computed(() =>
    camposOriginal(
      this.propuesta().original,
      id => this.opcionesProyecto().find(x => x.proyectoId === id)?.proyectoNombre ?? id,
      id => this.etiquetaInstancia()(id),
    ),
  );

  /** La persona se sugirió por el nombre de la nota (el CSA puede cambiarla). */
  protected readonly personaSugerida = signal(false);
  /** Para no volver a sugerir sobre lo que el CSA ya cambió: propuesta y nombre ya revisados. */
  private sugerenciaHecha: string | null = null;

  constructor() {
    // Cada vez que llega la propuesta de la base, el formulario parte de ella.
    effect(() => {
      const p = this.propuesta();
      untracked(() => (this.form = formDePropuesta(p)));
    });

    // Si `responsable_nombre` coincide con una persona registrada, se preselecciona.
    void this.responsables.asegurar();
    effect(() => {
      const p = this.propuesta();
      const lista = this.responsables.lista();
      const esPrueba = this.esPrueba();
      untracked(() => {
        const clave = `${p.id}|${p.responsable_nombre ?? ''}`;
        if (!lista.length || this.sugerenciaHecha === clave) return;
        this.sugerenciaHecha = clave;
        if (this.responsableId()) return;
        const id = buscarResponsable(p.responsable_nombre, lista, esPrueba);
        if (id) {
          this.responsableId.set(id);
          this.personaSugerida.set(true);
        }
      });
    });
  }

  /** Para "Aceptar todo": si se detiene aquí por datos faltantes. */
  incompleta(): boolean {
    return !estaCompleta(this.form);
  }

  /** Título que se muestra en "Aceptar todo" si se detiene aquí. */
  titulo(): string {
    return this.form.titulo || this.propuesta().titulo || 'compromiso sin título';
  }

  protected alElegirProyecto(proyectoId: string): void {
    this.form.proyectoId = proyectoId;
    const proyecto = this.opcionesProyecto().find(x => x.proyectoId === proyectoId);
    if (proyecto) this.form.clienteNombre = proyecto.clienteNombre ?? '';
  }

  protected hayCambios(): boolean {
    return Object.keys(cambiosDePropuesta(this.propuesta(), this.form, this.cartera())).length > 0;
  }

  protected async guardar(): Promise<void> {
    this.aviso.set(null);
    const invalido = validarParaGuardar(this.form);
    if (invalido) {
      this.error.set(errorLocal(invalido));
      return;
    }
    const cambios = cambiosDePropuesta(this.propuesta(), this.form, this.cartera());
    if (!Object.keys(cambios).length) {
      this.aviso.set('No hay cambios que guardar.');
      return;
    }
    this.ocupado.set(true);
    this.error.set(null);
    const r = await this.repo.editar(this.propuesta().id, cambios);
    this.ocupado.set(false);
    if (!r.ok) {
      this.error.set(r.error);
      return;
    }
    this.aviso.set('Guardado.');
    this.cambio.emit();
  }

  /**
   * Acepta. Si hay cambios sin guardar, primero los guarda. Regresa si quedó
   * aceptada. `silencioso` lo usa "Aceptar todo": recarga una sola vez al final.
   */
  async aceptar(opciones: { silencioso?: boolean } = {}): Promise<boolean> {
    this.aviso.set(null);
    const invalido = validarParaAceptar(this.form);
    if (invalido) {
      this.error.set(errorLocal(invalido));
      return false;
    }
    this.ocupado.set(true);
    this.error.set(null);
    const cambios = cambiosDePropuesta(this.propuesta(), this.form, this.cartera());
    const conCambios = Object.keys(cambios).length > 0;
    if (conCambios) {
      const guardado = await this.repo.editar(this.propuesta().id, cambios);
      if (!guardado.ok) {
        this.ocupado.set(false);
        this.error.set(guardado.error);
        return false;
      }
    }
    const r = await this.repo.aceptar(this.propuesta().id, this.responsableId());
    this.ocupado.set(false);
    if (!r.ok) {
      this.error.set(r.error);
      // Los cambios sí quedaron guardados: que la tarjeta los muestre.
      if (conCambios && !opciones.silencioso) this.cambio.emit();
      return false;
    }
    if (!opciones.silencioso) this.cambio.emit();
    return true;
  }

  protected async descartar(): Promise<void> {
    if (!this.motivo.trim()) {
      this.error.set(errorLocal('Escribe el motivo del descarte.'));
      return;
    }
    this.ocupado.set(true);
    this.error.set(null);
    const r = await this.repo.descartar(this.propuesta().id, this.motivo.trim());
    this.ocupado.set(false);
    if (!r.ok) {
      this.error.set(r.error);
      return;
    }
    this.cambio.emit();
  }
}
