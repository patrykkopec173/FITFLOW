"""Deterministic design-reference PNG, not an emulator screenshot.

Mirrors Home's documented content and central palette for visual review when a
native browser/emulator is unavailable. The Expo app remains the source of truth.
"""

from pathlib import Path
import re
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
TOKENS = (ROOT / "src/design/tokens.ts").read_text()


def token(name):
    match = re.search(rf"\b{name}:\s*'(#[0-9A-Fa-f]{{6}})'", TOKENS)
    if not match:
        raise ValueError(f"Missing colour token: {name}")
    return match.group(1)


COLORS = {key: token(key) for key in [
    "canvas", "surface", "ink", "muted", "line", "quiet", "atlantic",
    "atlanticStrong", "slate", "onDark", "mutedOnDark", "status", "white",
]}

FONT_ROOT = ROOT / "node_modules/@expo-google-fonts/barlow"
FONTS = {
    "regular": FONT_ROOT / "400Regular/Barlow_400Regular.ttf",
    "medium": FONT_ROOT / "500Medium/Barlow_500Medium.ttf",
    "semibold": FONT_ROOT / "600SemiBold/Barlow_600SemiBold.ttf",
    "bold": FONT_ROOT / "700Bold/Barlow_700Bold.ttf",
    "brand": FONT_ROOT / "700Bold_Italic/Barlow_700Bold_Italic.ttf",
}


def render(width=390, height=844, scroll_offset=0):
    scale = width / 390
    out = Image.new("RGB", (round(width * 3), round(height * 3)), COLORS["canvas"])
    draw = ImageDraw.Draw(out)
    offset = scroll_offset

    def s(value):
        return round(value * scale * 3)

    def xy(x, y):
        return (s(x), s(y - offset))

    def font(size, weight="regular"):
        return ImageFont.truetype(str(FONTS[weight]), s(size))

    def txt(text, x, y, size, fill="ink", weight="regular", anchor=None):
        draw.text(xy(x, y), text, font=font(size, weight), fill=COLORS.get(fill, fill), anchor=anchor)

    def rect(x0, y0, x1, y1, fill, radius=0, outline=None, width=1):
        coords = (*xy(x0, y0), *xy(x1, y1))
        args = dict(fill=COLORS.get(fill, fill), outline=COLORS.get(outline, outline), width=s(width))
        if radius:
            draw.rounded_rectangle(coords, radius=s(radius), **args)
        else:
            draw.rectangle(coords, **args)

    def line(coords, fill, width=1):
        draw.line([xy(x, y) for x, y in coords], fill=COLORS.get(fill, fill), width=s(width), joint="curve")

    def circle(x, y, r, fill):
        draw.ellipse((*xy(x-r, y-r), *xy(x+r, y+r)), fill=COLORS.get(fill, fill))

    # Brand and local identity.
    txt("fitflow", 21, 68, 31, weight="brand")
    circle(349, 88, 21, "quiet")
    txt("P", 349, 89, 16, weight="semibold", anchor="mm")

    txt("TUESDAY, 24 NOVEMBER", 21, 147, 10.6, "muted", "semibold")
    txt("Today", 20, 169, 41, "ink", "bold")

    # Seven-day week, selected Tuesday. Dots correspond to actual scheduled sessions.
    names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    dates = [23, 24, 25, 26, 27, 28, 29]
    for i, (name, date) in enumerate(zip(names, dates)):
        cx = 42 + 51 * i
        if date == 24:
            rect(cx - 22, 255, cx + 22, 327, "atlantic", radius=11)
        selected = date == 24
        txt(name, cx, 265, 13.5, "white" if selected else "muted", "medium", "mt")
        txt(str(date), cx, 286, 21, "white" if selected else "ink", "semibold", "mt")
        if date in (23, 24, 26):
            circle(cx, 316, 3, "white" if selected else "atlantic")

    # Spacing makes the workout easier to scan; the user scrolls for summary data.
    rect(20, 348, 370, 715, "slate", radius=23)
    txt("TODAY'S WORKOUT", 44, 370, 11, "mutedOnDark", "semibold")
    rect(260, 359, 348, 391, "status", radius=15)
    # A tiny calendar mark gives the badge a real status cue.
    rect(271, 368, 284, 382, "ink", radius=2)
    rect(272, 370, 283, 381, "status", radius=1)
    line([(275, 366), (275, 371)], "ink", 1.4)
    line([(280, 366), (280, 371)], "ink", 1.4)
    txt("Scheduled", 289, 368, 12.5, "ink", "medium")
    txt("Upper A", 43, 408, 34, "onDark", "bold")
    txt("6 exercises   ·   55 min", 44, 455, 14, "onDark")
    txt("Strength", 287, 455, 13, "mutedOnDark", "medium")
    line([(44, 493), (346, 493)], "#66747A", .8)
    txt("Bench press", 44, 506, 15.5, "onDark")
    txt("3 × 8", 345, 506, 15.5, "onDark", "semibold", "ra")
    line([(44, 544), (346, 544)], "#66747A", .8)
    txt("Chest-supported row", 44, 557, 15.5, "onDark")
    txt("3 × 10", 345, 557, 15.5, "onDark", "semibold", "ra")
    line([(44, 595), (346, 595)], "#66747A", .8)
    txt("View all exercises", 44, 610, 14, "mutedOnDark")
    line([(338, 613), (344, 620), (338, 627)], "mutedOnDark", 1.5)
    rect(40, 650, 350, 699, "atlanticStrong", radius=11)
    txt("Start workout", 195, 660, 17, "white", "semibold", "mt")
    line([(322, 674), (338, 674)], "white", 2)
    line([(332, 669), (338, 674), (332, 679)], "white", 2)

    # Quiet progress evidence below the dominant workout task.
    txt("Your week", 20, 755, 24.5, "ink", "bold")
    txt("1 / 3", 20, 800, 37, "ink", "bold")
    line([(121, 809), (121, 840)], "line", 1)
    txt("sessions completed", 138, 814, 14, "muted")
    for i in range(3):
        x = 20 + i * 119
        rect(x, 858, x + 111, 868, "atlanticStrong" if i == 0 else "quiet", radius=4)
    txt("Open calendar", 20, 889, 14, "atlantic", "semibold")
    line([(112, 894), (117, 899), (112, 904)], "atlantic", 1.4)

    line([(20, 938), (370, 938)], "line", 1)
    # Simple calendar icon.
    rect(22, 954, 44, 975, "muted", radius=3)
    rect(24, 957, 42, 973, "canvas", radius=1)
    line([(28, 950), (28, 959)], "muted", 2)
    line([(37, 950), (37, 959)], "muted", 2)
    txt("UP NEXT", 55, 949, 10.7, "muted", "semibold")
    txt("Thu, 26 Nov · Lower A", 55, 969, 16, "ink", "semibold")

    # Fixed system chrome remains visible as the content beneath it scrolls.
    offset = 0
    if scroll_offset:
        rect(0, 0, 390, 43, "canvas")
    txt("9:41", 23, 16, 15, weight="semibold")
    for i, h in enumerate([5, 8, 11, 14]):
        rect(310 + i * 5, 34 - h, 313 + i * 5, 34, "ink", radius=1)
    rect(342, 20, 365, 33, "ink", radius=3)
    rect(344, 22, 361, 31, "surface", radius=2)
    rect(365, 24, 368, 29, "ink", radius=1)

    # Global assistant is present but subordinate. Does not cover the session CTA.
    circle(345, 761, 25, "atlantic")
    txt("AI", 345, 761, 15, "white", "semibold", "mm")

    # Fixed navigation — only Home is implemented in the current milestone.
    rect(0, 796, 390, 844, "surface")
    line([(0, 796), (390, 796)], "line", 1)
    labels = ["Home", "Training", "Nutrition", "Progress"]
    for i, label in enumerate(labels):
        x = 49 + i * 97
        colour = "atlantic" if i == 0 else "muted"
        if i == 0:
            draw.polygon([xy(x-8, 810), xy(x, 804), xy(x+8, 810), xy(x+8, 821), xy(x-8, 821)], fill=COLORS[colour])
            rect(x-3, 815, x+3, 822, "surface", radius=1)
        elif i == 1:
            line([(x-10, 814), (x+10, 814)], colour, 2.2)
            for dx in (-11, -7, 7, 11):
                line([(x+dx, 807), (x+dx, 821)], colour, 2)
        elif i == 2:
            line([(x-5, 806), (x-5, 821)], colour, 2)
            line([(x+6, 806), (x+6, 821)], colour, 2)
            line([(x-9, 806), (x-9, 812)], colour, 1.5)
            line([(x-1, 806), (x-1, 812)], colour, 1.5)
        else:
            for dx, ht in [(-8, 7), (0, 13), (8, 17)]:
                rect(x+dx-2, 823-ht, x+dx+2, 823, colour, radius=1)
        txt(label, x, 826, 12.5, colour, "semibold" if i == 0 else "medium", "mt")
    # No fake screenshot claim: this image is a deterministic visual composition.
    state = "scrolled" if scroll_offset else "top"
    output = ROOT / "preview" / f"home-scroll-{state}-{width}x{height}.png"
    output.parent.mkdir(parents=True, exist_ok=True)
    out.save(output)
    print(output)


if __name__ == "__main__":
    w = int(sys.argv[1]) if len(sys.argv) > 1 else 390
    h = int(sys.argv[2]) if len(sys.argv) > 2 else 844
    offset = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    render(w, h, offset)
