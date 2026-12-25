#!/usr/bin/env python3
"""Gera o layout de botões da PLF para o app VoidLink (iPhone).

Entrada: tools/layout-plf.json. Saídas: o .bin que o app importa e o .js que a
página /celular usa para desenhar o mapa, para os dois nunca ficarem diferentes.

O .bin é um NSKeyedArchiver com uma lista de perfis; cada perfil guarda os botões,
também arquivados. Campos e valores padrão conferidos no código do VoidLink
(ramo Integration, commit db856af): OSCProfile.m e OnScreenButtonState.m.
"""
import argparse, json, plistlib, sys
from pathlib import Path
from plistlib import UID

RAIZ = Path(__file__).resolve().parent.parent
TECLAS = {"WASDPAD", "MOUSEPAD", "SHIFT", "CTRL", "SPACE", "TAB", "ESC", "ALT", "M_LEFT", "M_RIGHT", "M_MIDDLE", "SOFTKEYBOARD"} | set("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")
TELA = (844, 390)  # iPhone de 6,1 polegadas, deitado, em pontos
MINIMO = 38        # menor lado aceitável de um botão, em pontos


class Arquivo:
    """Monta um NSKeyedArchiver simples."""

    def __init__(self):
        self.objetos, self.classes = ["$null", None], {}

    def por(self, valor):
        self.objetos.append(valor)
        return UID(len(self.objetos) - 1)

    def classe(self, *nomes):
        if nomes not in self.classes:
            self.classes[nomes] = self.por({"$classname": nomes[0], "$classes": list(nomes)})
        return self.classes[nomes]

    def lista(self, itens, *classe):
        return self.por({"NS.objects": [self.por(i) for i in itens], "$class": self.classe(*classe)})

    def fechar(self, raiz):
        self.objetos[1] = raiz
        return plistlib.dumps({"$version": 100000, "$archiver": "NSKeyedArchiver", "$top": {"root": UID(1)}, "$objects": self.objetos}, fmt=plistlib.FMT_BINARY, sort_keys=False)


def botao(b, ordem, sens):
    a = Arquivo()
    mira = "MOUSEPAD" in b["cmd"]
    area = b.get("tipo") == "area"
    forte = b.get("tipo") == "forte"
    fator = sens if mira else 1.0
    return a.fechar({
        "name": a.por(b["cmd"]), "alias": a.por(b["rotulo"]), "position": a.por("{%s, %s}" % (b["x"], b["y"])),
        "widgetShape": a.por(b["forma"]), "sequenceSet": a.lista([], "NSSet", "NSObject"),
        "buttonType": 1, "sizeReference": 0, "slideMode": b["modo"], "mouseButtonAction": b.get("mouse", 0),
        "sequence": ordem, "parentSequence": -1, "revealMode": 0, "bulkMoveEnabled": True, "folded": False, "isHidden": False,
        "widthFactor": float(b["l"]), "heightFactor": float(b["a"]), "componentSizeFactor": 1.0, "oscLayerSizeFactor": 0.0,
        "sensitivityFactorX": fator, "sensitivityFactorY": fator, "slideThreshold": 6.0,
        "yawFactor": 1.0, "pitchFactor": 1.0, "rollFactor": 1.0, "decelerationRateX": 0.5, "decelerationRateY": 0.5,
        "touchPointAnchored": False, "stickIndicatorOffset": 95.0, "minStickOffset": 0.0, "walkModeThreshold": 16383.0,
        "backgroundAlpha": 0.04 if b["cmd"] == "MOUSEPAD" else 0.15 if area else 0.5 if forte else 0.4,
        "labelAlpha": 0.0 if b["cmd"] == "MOUSEPAD" else 0.82, "borderAlpha": 0.05 if b["cmd"] == "MOUSEPAD" else 0.3,
        "highlightAlpha": 0.77, "borderWidth": 0.0 if b["cmd"] == "MOUSEPAD" else 1.5, "highlightSizeFactor": 1.0,
        "vibrationStyle": 0, "animatesTransition": True, "autoDockTimer": 0, "dockedAlpha": 0.2,
        # Repetição automática sempre desligada: seria macro.
        "autoTapInterval": 0, "autoTapRepeats": 0,
        "sprintKeyActionType": 0, "sprintKeyThreshold": 0.6, "walkKeyActionType": 0, "walkKeyThreshold": 0.08,
        "$class": a.classe("OnScreenButtonState", "NSObject"),
    })


def perfil(spec):
    a = Arquivo()
    mutavel = ("NSMutableArray", "NSArray", "NSObject")
    estados = [botao(b, i + 1, float(spec["sensibilidade"])) for i, b in enumerate(spec["botoes"])]
    vazio = a.por("")
    return a.fechar({
        "name": a.por(spec["nome"]), "buttonStates": a.lista(estados, *mutavel),
        "layoutOrientation": 0, "hasSecondaryLayout": False, "embedWithDefaultLayout": False, "isSelected": False,
        "unfoldedExclusiveFolderSequence": -1, "postExclusiveUnfoldedSequences": a.lista([], "NSSet", "NSObject"),
        "touchMode": 1, "touchPointerVelocityFactor": 1.0, "pointerVelocityModeDivider": 0.5,
        "normalizedStreamViewOffset": a.por("{0, 0}"), "streamViewScale": 1.0, "gamepadOverlayEnabled": False, "dualSenseTransient": 1.0,
        "useBuiltinGyro": True, "mapGyroTo": 0, "swapYawAndRoll": False, "yawPitchToRightStick": True, "rollToLeftStick": False, "synthesizePhysicalStick": True,
        "gyroSensitivityYaw": 3.0, "gyroSensitivityPitch": 3.0, "gyroSensitivityRoll": 1.0,
        "accelSensitivityX": 1.0, "accelSensitivityY": 1.0, "accelSensitivityZ": 1.0,
        "gyroToStickMinOffset": 0.0, "physicalLeftStickMinOffset": 0.0, "physicalRightStickMinOffset": 0.0,
        "controllerGyroSwitchMode": 0, "reverseGyroHoldButton": False, "controllerGyroSwitchHold": 16777215, "controllerGyroSwitchToggle": 16777215,
        "pressureCurvePoints": a.lista([0.0, 0.0, 1.0, 1.0], *mutavel), "phase1StrokeSampleIndexEnd": 10, "phase2StrokeSampleIndexEnd": 24,
        "strokeEqualizationStrength": 1.0, "pressureCurveEnabled": False, "doubleTapShorcutEnabled": False, "squeezeShorcutEnabled": False,
        "brushShortcut": vazio, "eraserShortcut": vazio, "squeezeStartShortcut": vazio, "squeezeEndShortcut": vazio,
        "reverseBarrelRoll": False, "pencilPausesNativeTouch": False, "disablePencilSlideGestures": False, "pencilHoverMode": 0,
        "$class": a.classe("OSCProfile", "NSObject"),
    })


def conferir(spec):
    """Comando existe, botão cabe na tela, é grande o bastante e não cobre outro."""
    erros, caixas = [], []
    for b in spec["botoes"]:
        for parte in b["cmd"].split("-"):
            if parte not in TECLAS:
                erros.append(f"{b['id']}: comando desconhecido {parte}")
        l, a = b["l"] / 10000 * TELA[0], b["a"] / 10000 * TELA[0]
        x, y = b["x"] * TELA[0], b["y"] * TELA[1]
        c = (x - l / 2, y - a / 2, x + l / 2, y + a / 2)
        if c[0] < 0 or c[1] < 0 or c[2] > TELA[0] or c[3] > TELA[1]:
            erros.append(f"{b['id']}: passa da tela {[round(v) for v in c]}")
        if min(l, a) < MINIMO:
            erros.append(f"{b['id']}: pequeno demais ({min(l, a):.0f} pt)")
        if b["cmd"] != "MOUSEPAD":  # a área de mirar fica embaixo dos botões
            for outro, o in caixas:
                if c[0] < o[2] and o[0] < c[2] and c[1] < o[3] and o[1] < c[3]:
                    erros.append(f"{b['id']}: cobre {outro}")
            caixas.append((b["id"], c))
    return erros


def main():
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--layout", default=RAIZ / "tools/layout-plf.json", type=Path)
    p.add_argument("--bin", default=RAIZ / "site/kit/PLF-layout-iPhone.bin", type=Path)
    p.add_argument("--js", default=RAIZ / "site/celular-botoes.js", type=Path)
    n = p.parse_args()
    spec = json.loads(n.layout.read_text("utf-8"))
    erros = conferir(spec)
    if erros:
        sys.exit("Layout com erro:\n  " + "\n  ".join(erros))
    raiz = Arquivo()
    lista = {"NS.objects": [raiz.por(perfil(spec))]}
    lista["$class"] = raiz.classe("NSMutableArray", "NSArray", "NSObject")
    n.bin.parent.mkdir(parents=True, exist_ok=True)
    n.bin.write_bytes(raiz.fechar(lista))
    campos = ("id", "cmd", "rotulo", "nome", "faz", "x", "y", "l", "a", "forma", "modo", "tipo")
    itens = ",\n  ".join(json.dumps({k: b[k] for k in campos if k in b}, ensure_ascii=False) for b in spec["botoes"])
    n.js.write_text("// Gerado por tools/gerar_layout_iphone.py. Não edite: mude tools/layout-plf.json e rode de novo.\nwindow.PLF_BOTOES = [\n  " + itens + "\n];\n", "utf-8")
    print(f"ok: {len(spec['botoes'])} botões, {n.bin.name} com {n.bin.stat().st_size} bytes")


if __name__ == "__main__":
    main()
