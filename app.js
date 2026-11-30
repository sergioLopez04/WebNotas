import { db, auth } from "./sdk.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";


const tablero = document.querySelector("#board");
let usuario = null;
let notas = [];
let elementosNota = {};
let dejarDeEscuchar = null;
let notaEnEdicion = null;
let notaPorBorrar = null;
let registrando = false;

function avisar(texto) {
  const aviso = document.querySelector("#toast");
  aviso.textContent = texto;
  aviso.classList.add("visible");
  setTimeout(() => aviso.classList.remove("visible"), 2500);
}

function dibujarNota(nota) {
  let elemento = elementosNota[nota.id];
  if (!elemento) {
    elemento = document.createElement("article");
    elemento.className = "note";
    elemento.dataset.id = nota.id;
    elemento.innerHTML = '<span class="note-grip">...</span><div class="note-text"></div><span class="note-date"></span>';
    agregarGestos(elemento);
    tablero.append(elemento);
    elementosNota[nota.id] = elemento;
  }

  elemento.className = "note color-" + (nota.color || "green");
  elemento.style.left = nota.coordenadaX + "px";
  elemento.style.top = nota.coordenadaY + "px";
  elemento.querySelector(".note-text").textContent = nota.texto;
  elemento.querySelector(".note-date").textContent = nota.fechaCreacion ? nota.fechaCreacion.toDate().toLocaleDateString("es-ES") : "";
}

function dibujarTablero() {
  document.querySelector("#empty-state").hidden = notas.length > 0;
  document.querySelector("#note-count").textContent = notas.length;
  notas.forEach(dibujarNota);
  Object.keys(elementosNota).forEach((id) => {
    if (!notas.find((nota) => nota.id === id) && (!notaPorBorrar || notaPorBorrar.id !== id)) {
      elementosNota[id].remove();
      delete elementosNota[id];
    }
  });
}
function abrirEditor(id) {
  notaEnEdicion = id;
  const nota = notas.find((dato) => dato.id === id);
  document.querySelector("#editor-eyebrow").textContent = id ? "EDITAR NOTA" : "NUEVA NOTA";
  document.querySelector("#editor-title").textContent = id ? "Edita tu nota" : "Escribe tu nota";
  document.querySelector("#note-text").value = nota ? nota.texto : "";
  document.querySelector('input[name="color"][value="' + (nota ? nota.color : "green") + '"]').checked = true;
  document.querySelector("#editor-dialog").showModal();
}
document.querySelector("#auth-form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const correo = document.querySelector("#auth-email").value.trim();
  const contrasena = document.querySelector("#auth-password").value;
  const error = document.querySelector("#auth-error");
  error.textContent = "";
  try {
    if (registrando) await createUserWithEmailAndPassword(auth, correo, contrasena);
    else await signInWithEmailAndPassword(auth, correo, contrasena);
  } catch (problema) {
    error.textContent = "No se pudo entrar. Revisa el correo y la contrasena.";
    console.error(problema);
  }
});
document.querySelector("#toggle-auth-mode").addEventListener("click", () => {
  registrando = !registrando;
  document.querySelector("#auth-title").textContent = registrando ? "Crear cuenta" : "Iniciar sesión";
  document.querySelector("#auth-subtitle").textContent = registrando ? "Crea tu cuenta para guardar tus ideas." : "Entra para volver a tu tablero.";
  document.querySelector("#auth-toggle").firstChild.textContent = registrando ? "¿Ya tienes cuenta? " : "¿Aún no tienes cuenta? ";
  document.querySelector("#auth-submit").textContent = registrando ? "Registrarse" : "Iniciar sesión";
  document.querySelector("#toggle-auth-mode").textContent = registrando ? "Iniciar sesión" : "Registrarse";
});
document.querySelector("#google-login").addEventListener("click", async () => {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (problema) {
    document.querySelector("#auth-error").textContent = "No se pudo entrar con Google.";
    console.error(problema);
  }
});
document.querySelector("#logout-button").addEventListener("click", () => signOut(auth));
const botonNuevaNota = document.querySelector("#add-note");
let inicioBoton = null;
let botonMovido = false;
let ignorarClickBoton = false;

botonNuevaNota.addEventListener("pointerdown", (evento) => {
  inicioBoton = {
    x: evento.clientX,
    y: evento.clientY,
    izquierda: botonNuevaNota.getBoundingClientRect().left,
    arriba: botonNuevaNota.getBoundingClientRect().top
  };
  botonMovido = false;
  botonNuevaNota.setPointerCapture(evento.pointerId);
});

botonNuevaNota.addEventListener("pointermove", (evento) => {
  if (!inicioBoton) return;
  const cambioX = evento.clientX - inicioBoton.x;
  const cambioY = evento.clientY - inicioBoton.y;
  if (Math.hypot(cambioX, cambioY) > 6) {
    botonMovido = true;
    evento.preventDefault();
    botonNuevaNota.classList.add("dragging");
    botonNuevaNota.style.left = Math.max(0, Math.min(inicioBoton.izquierda + cambioX, window.innerWidth - botonNuevaNota.offsetWidth)) + "px";
    botonNuevaNota.style.top = Math.max(0, Math.min(inicioBoton.arriba + cambioY, window.innerHeight - botonNuevaNota.offsetHeight)) + "px";
    botonNuevaNota.style.right = "auto";
    botonNuevaNota.style.bottom = "auto";
  }
});

botonNuevaNota.addEventListener("pointerup", () => {
  if (botonMovido) {
    ignorarClickBoton = true;
    setTimeout(() => { ignorarClickBoton = false; }, 0);
  }
  botonNuevaNota.classList.remove("dragging");
  inicioBoton = null;
});

botonNuevaNota.addEventListener("click", () => {
  if (!ignorarClickBoton) abrirEditor(null);
});
document.querySelector("#close-editor").addEventListener("click", () => document.querySelector("#editor-dialog").close());
document.querySelector("#note-form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const texto = document.querySelector("#note-text").value.trim();
  const color = document.querySelector('input[name="color"]:checked').value;
  try {
    if (notaEnEdicion) {
      await updateDoc(doc(db, "usuarios", usuario.uid, "notas", notaEnEdicion), { texto, color });
    } else {
      await addDoc(collection(db, "usuarios", usuario.uid, "notas"), {
        texto, color,
        coordenadaX: tablero.clientWidth / 2 - 88,
        coordenadaY: tablero.clientHeight / 2 - 75,
        fechaCreacion: serverTimestamp()
      });
    }
    document.querySelector("#editor-dialog").close();
  } catch (problema) {
    console.error(problema);
    avisar("No se pudo guardar la nota.");
  }
});
function agregarGestos(elemento) {
  let inicio = null;
  let arrastrando = false;
  let ultimoToque = 0;
  let puntero = null;

  elemento.addEventListener("pointerdown", (evento) => {
    if (evento.button !== undefined && evento.button !== 0) return;
    puntero = evento.pointerId;
    const rect = elemento.getBoundingClientRect();
    const rectTablero = tablero.getBoundingClientRect();
    inicio = {
      x: evento.clientX, y: evento.clientY,
      izquierda: rect.left - rectTablero.left,
      arriba: rect.top - rectTablero.top,
      tiempo: Date.now(), velocidad: 0,
      ultimoX: evento.clientX, ultimoTiempo: Date.now()
    };
    arrastrando = false;
    elemento.setPointerCapture(puntero);
  });

  elemento.addEventListener("pointermove", (evento) => {
    if (!inicio || evento.pointerId !== puntero) return;
    const cambioX = evento.clientX - inicio.x;
    const cambioY = evento.clientY - inicio.y;
    const ahora = Date.now();
    inicio.velocidad = (evento.clientX - inicio.ultimoX) / Math.max(1, ahora - inicio.ultimoTiempo);
    inicio.ultimoX = evento.clientX;
    inicio.ultimoTiempo = ahora;
    if (!arrastrando && Math.hypot(cambioX, cambioY) > 7) {
      arrastrando = true;
      ultimoToque = 0;
      elemento.classList.add("dragging");
    }
    if (!arrastrando) return;
    evento.preventDefault();
    elemento.style.left = Math.max(0, Math.min(inicio.izquierda + cambioX, tablero.clientWidth - elemento.offsetWidth)) + "px";
    elemento.style.top = Math.max(0, Math.min(inicio.arriba + cambioY, tablero.clientHeight - elemento.offsetHeight)) + "px";
  });

  async function terminar(evento) {
    if (!inicio || evento.pointerId !== puntero) return;
    const cambioX = evento.clientX - inicio.x;
    const cambioY = evento.clientY - inicio.y;
    const id = elemento.dataset.id;
    const nota = notas.find((dato) => dato.id === id);

    if (arrastrando) {
      elemento.classList.remove("dragging");
      const esSwipe = Math.abs(cambioX) > 95 && Math.abs(cambioX) > Math.abs(cambioY) * 1.3 && Date.now() - inicio.tiempo < 650 && (Math.abs(inicio.velocidad) > 0.48 || Math.abs(cambioX) > 150);
      if (esSwipe) {
        elemento.classList.add("swiping");
        elemento.style.transform = "translateX(" + (cambioX > 0 ? tablero.clientWidth : -tablero.clientWidth) + "px)";
        elemento.style.opacity = "0";
        setTimeout(() => {
          notaPorBorrar = { id, nota, elemento };
          document.querySelector("#delete-dialog").showModal();
        }, 300);
      } else {
        try {
          await updateDoc(doc(db, "usuarios", usuario.uid, "notas", id), {
            coordenadaX: parseFloat(elemento.style.left), coordenadaY: parseFloat(elemento.style.top)
          });
        } catch (problema) {
          avisar("No se pudo guardar la posicion.");
          console.error(problema);
        }
      }
    } else if (ultimoToque && Date.now() - ultimoToque < 320) {
      ultimoToque = 0;
      abrirEditor(id);
    } else {
      ultimoToque = Date.now();
    }
    inicio = null;
    puntero = null;
    arrastrando = false;
  }

  elemento.addEventListener("pointerup", terminar);
  elemento.addEventListener("pointercancel", terminar);
}
document.querySelector("#cancel-delete").addEventListener("click", () => document.querySelector("#delete-dialog").close());
document.querySelector("#delete-dialog").addEventListener("close", () => {
  if (!notaPorBorrar || document.querySelector("#delete-dialog").returnValue === "confirm") return;
  notaPorBorrar.elemento.classList.remove("swiping");
  notaPorBorrar.elemento.style.opacity = "1";
  notaPorBorrar.elemento.style.transform = "";
  notaPorBorrar = null;
});
document.querySelector("#confirm-delete").addEventListener("click", async () => {
  if (!notaPorBorrar) return;
  const id = notaPorBorrar.id;
  document.querySelector("#delete-dialog").close("confirm");
  notaPorBorrar = null;
  try {
    await deleteDoc(doc(db, "usuarios", usuario.uid, "notas", id));
  } catch (problema) {
    const elemento = elementosNota[id];
    if (elemento) { elemento.classList.remove("swiping"); elemento.style.opacity = "1"; elemento.style.transform = ""; }
    avisar("No se pudo borrar la nota.");
    console.error(problema);
  }
});
onAuthStateChanged(auth, (sesion) => {
  usuario = sesion;
  const aplicacion = document.querySelector("#app-shell");
  const acceso = document.querySelector("#auth-screen");
  if (dejarDeEscuchar) dejarDeEscuchar();
  if (!sesion) {
    notas = [];
    Object.values(elementosNota).forEach((elemento) => elemento.remove());
    elementosNota = {};
    aplicacion.hidden = true;
    acceso.hidden = false;
    return;
  }
  acceso.hidden = true;
  aplicacion.hidden = false;
  document.querySelector("#user-email").textContent = sesion.email;
  dejarDeEscuchar = onSnapshot(collection(db, "usuarios", sesion.uid, "notas"), (resultado) => {
    notas = [];
    resultado.docs.forEach((documento) => {
      notas.push({ id: documento.id, ...documento.data() });
    });
    dibujarTablero();
  });
});

