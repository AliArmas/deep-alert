declare namespace DeepAlert {
  type Type = 'success' | 'error' | 'warning' | 'info' | 'question' | 'loading';
  type Sound = 'cristal' | 'marimba' | 'retro' | 'suave' | false;
  type Anim = 'spring' | 'drop' | 'flip' | 'jelly' | 'slide';
  type Look = 'classic' | 'solid' | 'cover' | 'glass';
  type Position = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  type Tune = Type | 'party' | 'tick' | 'close';

  interface Texts { ok?: string; close?: string; region?: string; error?: string; step?: (index: number, total: number) => string }
  interface Config {
    sound: Sound; volume: number; anim: Anim; look: Look; position: Position;
    /** Milisegundos; 0 = no se cierra sola */
    duration: number;
    max: number; lang: 'es' | 'en'; text: Texts;
  }
  interface Base { type?: Type; title?: string; text?: string; sound?: Sound }
  interface ToastOptions extends Base {
    duration?: number; position?: Position; anim?: Anim;
    action?: { label: string; onClick?: () => void };
    onClose?: (reason: string) => void;
  }
  interface Toast { close(): Promise<string>; update(options: ToastOptions): void; closed: Promise<string>; el?: HTMLElement }
  interface Progress { set(percent: number): void; done(title: string): void; fail(title: string): void; close(): Promise<string> }
  interface AlertOptions extends Base {
    look?: Look; anim?: Anim;
    confirmText?: string; cancelText?: string; denyText?: string;
    /** true o las propiedades del <input>: { type, placeholder, value... } */
    input?: boolean | Partial<Pick<HTMLInputElement, 'type' | 'placeholder' | 'value' | 'min' | 'max' | 'step' | 'maxLength' | 'autocomplete' | 'inputMode'>>;
    /** Devuelve el mensaje de error, o vacío si está bien */
    validate?: (value: string) => string | false | null | undefined | void;
    /** Muestra carga en el botón. Si devuelve opciones, la ventana se convierte en ellas */
    onConfirm?: (value: string | undefined) => Promise<AlertOptions | void> | AlertOptions | void;
    /** Mantener presionado para confirmar: true o milisegundos */
    hold?: boolean | number;
    /** Se cierra sola tras estos milisegundos */
    timer?: number;
    confetti?: boolean;
    /** false = no se cierra con Escape ni tocando afuera */
    dismissible?: boolean;
    /** Dibuja la alerta dentro de este elemento, sin modal */
    mount?: HTMLElement;
  }
  interface AlertResult { ok: boolean; value?: string; reason: 'confirm' | 'deny' | 'cancel' | 'dismiss' | 'timer' }
  type Message<T> = string | ToastOptions | ((value: T) => string | ToastOptions);

  interface Api {
    config(options: Partial<Config>): Config;
    alert(options: AlertOptions): Promise<AlertResult>;
    alert(title: string, options?: AlertOptions): Promise<AlertResult>;
    steps(list: AlertOptions[]): Promise<{ ok: boolean; values: (string | undefined)[] }>;
    toast(options: ToastOptions): Toast;
    toast(title: string, options?: ToastOptions): Toast;
    success(title: string | ToastOptions, options?: ToastOptions): Toast;
    error(title: string | ToastOptions, options?: ToastOptions): Toast;
    warning(title: string | ToastOptions, options?: ToastOptions): Toast;
    info(title: string | ToastOptions, options?: ToastOptions): Toast;
    promise<T>(promise: Promise<T> | (() => Promise<T>), messages: { loading: string | ToastOptions; success: Message<T>; error: Message<any> }): Promise<T>;
    progress(title: string | ToastOptions, options?: ToastOptions): Progress;
    island(title: string | (Base & { duration?: number }), options?: Base & { duration?: number }): { close(): void };
    confetti(options?: { count?: number; colors?: string[] }): void;
    play(tune: Tune, sound?: Sound): void;
    closeAll(): void;
    readonly analyser: AnalyserNode | undefined;
  }
}
declare const DeepAlert: DeepAlert.Api & { default: DeepAlert.Api };
export = DeepAlert;
