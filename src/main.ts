import { App } from './app/App';

window.addEventListener('DOMContentLoaded', () => {
    console.log("DOM loaded. Starting MQ Visualiser...");
    try {
        const canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
        if (canvas) {
            const app = new App(canvas);
            app.start();
            console.log("App successfully started rendering loop.");
        } else {
            console.error("Canvas element not found!");
        }
    } catch (e) {
        console.error("FATAL INITIALIZATION ERROR:", e);
        document.body.innerHTML += `<div style="color:red; position:absolute; top:50px; left:10px; z-index:9999;">ERROR: ${(e as any).message}</div>`;
    }
});
