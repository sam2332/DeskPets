"""
ZenGarden Asset Generator
Generates pixel art backgrounds and animated creature sprites.
"""

import os
from pathlib import Path

try:
    from PIL import Image, ImageDraw
except ImportError:
    print("Installing Pillow...")
    os.system("pip install Pillow")
    from PIL import Image, ImageDraw

# Output directories
ASSETS_DIR = Path(__file__).parent.parent / "src" / "renderer" / "assets"
CREATURES_DIR = ASSETS_DIR / "creatures"
BACKGROUNDS_DIR = ASSETS_DIR / "backgrounds"


def ensure_dirs():
    """Create output directories if they don't exist."""
    CREATURES_DIR.mkdir(parents=True, exist_ok=True)
    BACKGROUNDS_DIR.mkdir(parents=True, exist_ok=True)


def generate_background_garden():
    """Generate a peaceful garden background."""
    width, height = 400, 200
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Sky gradient (top half - but we keep it transparent for desktop visibility)
    # Just add some ground elements

    # Ground (bottom 40%)
    ground_y = int(height * 0.6)
    
    # Grass base
    for y in range(ground_y, height):
        # Gradient from light to dark green
        ratio = (y - ground_y) / (height - ground_y)
        green = int(120 - ratio * 30)
        draw.line([(0, y), (width, y)], fill=(60, green, 40, 200))

    # Add some grass tufts
    import random
    random.seed(42)  # Reproducible
    for _ in range(50):
        x = random.randint(0, width)
        y = random.randint(ground_y, height - 5)
        tuft_height = random.randint(3, 8)
        green = random.randint(80, 140)
        draw.line([(x, y), (x, y - tuft_height)], fill=(50, green, 30, 255), width=1)
        draw.line([(x - 1, y), (x - 2, y - tuft_height + 2)], fill=(50, green, 30, 255), width=1)
        draw.line([(x + 1, y), (x + 2, y - tuft_height + 2)], fill=(50, green, 30, 255), width=1)

    # Add some flowers
    flower_colors = [(255, 100, 100), (255, 200, 100), (200, 100, 255), (100, 200, 255)]
    for _ in range(15):
        x = random.randint(10, width - 10)
        y = random.randint(ground_y + 10, height - 10)
        color = random.choice(flower_colors)
        # Stem
        draw.line([(x, y), (x, y - 8)], fill=(50, 120, 30, 255), width=1)
        # Flower
        draw.ellipse([(x - 3, y - 12), (x + 3, y - 6)], fill=(*color, 255))
        draw.ellipse([(x - 1, y - 10), (x + 1, y - 8)], fill=(255, 255, 100, 255))

    img.save(BACKGROUNDS_DIR / "garden.png")
    print(f"Created: {BACKGROUNDS_DIR / 'garden.png'}")


def generate_background_desk():
    """Generate a desk/workspace background."""
    width, height = 400, 200
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Desk surface (bottom portion)
    desk_y = int(height * 0.55)
    
    # Wood grain desk
    for y in range(desk_y, height):
        ratio = (y - desk_y) / (height - desk_y)
        brown = int(139 - ratio * 20)
        draw.line([(0, y), (width, y)], fill=(brown + 40, brown, brown - 30, 220))

    # Wood grain lines
    import random
    random.seed(123)
    for _ in range(20):
        y = random.randint(desk_y + 5, height - 5)
        x_start = random.randint(0, width // 2)
        x_end = x_start + random.randint(50, 150)
        draw.line([(x_start, y), (x_end, y)], fill=(100, 70, 40, 100), width=1)

    # Add a coffee mug
    mug_x, mug_y = 350, desk_y - 5
    # Mug body
    draw.rectangle([(mug_x, mug_y), (mug_x + 20, mug_y + 25)], fill=(240, 240, 240, 255))
    # Mug handle
    draw.arc([(mug_x + 18, mug_y + 5), (mug_x + 28, mug_y + 20)], 270, 90, fill=(240, 240, 240, 255), width=3)
    # Coffee
    draw.rectangle([(mug_x + 2, mug_y + 2), (mug_x + 18, mug_y + 8)], fill=(80, 50, 30, 255))

    # Add a pencil
    draw.polygon([(50, desk_y + 10), (120, desk_y + 8), (120, desk_y + 14), (50, desk_y + 16)], fill=(255, 220, 100, 255))
    draw.polygon([(120, desk_y + 8), (130, desk_y + 11), (120, desk_y + 14)], fill=(255, 200, 180, 255))
    draw.rectangle([(45, desk_y + 9), (50, desk_y + 17)], fill=(255, 150, 150, 255))

    img.save(BACKGROUNDS_DIR / "desk.png")
    print(f"Created: {BACKGROUNDS_DIR / 'desk.png'}")


def draw_pixel_creature(draw, x, y, color, frame=0, state="idle"):
    """Draw a cute pixel creature at position (x, y)."""
    r, g, b = color
    dark = (max(0, r - 50), max(0, g - 50), max(0, b - 50))
    light = (min(255, r + 50), min(255, g + 50), min(255, b + 50))

    # Body bob animation
    bob = 0
    if state == "idle":
        bob = [0, -1, -1, 0][frame % 4]
    elif state == "walking":
        bob = [0, -1, 0, -1][frame % 4]

    # Body (rounded square)
    body_y = y + bob
    draw.ellipse([(x - 10, body_y - 10), (x + 10, body_y + 10)], fill=(*color, 255), outline=(*dark, 255))

    # Eyes
    eye_offset = 0
    if state == "walking":
        eye_offset = [-1, 0, 1, 0][frame % 4]
    
    # Left eye
    draw.ellipse([(x - 6 + eye_offset, body_y - 4), (x - 2 + eye_offset, body_y + 2)], fill=(255, 255, 255, 255))
    draw.ellipse([(x - 5 + eye_offset, body_y - 2), (x - 3 + eye_offset, body_y)], fill=(0, 0, 0, 255))
    
    # Right eye
    draw.ellipse([(x + 2 + eye_offset, body_y - 4), (x + 6 + eye_offset, body_y + 2)], fill=(255, 255, 255, 255))
    draw.ellipse([(x + 3 + eye_offset, body_y - 2), (x + 5 + eye_offset, body_y)], fill=(0, 0, 0, 255))

    # Cheeks (blush)
    draw.ellipse([(x - 9, body_y + 1), (x - 5, body_y + 4)], fill=(255, 180, 180, 150))
    draw.ellipse([(x + 5, body_y + 1), (x + 9, body_y + 4)], fill=(255, 180, 180, 150))

    # Mouth
    if state == "cheering":
        # Big happy mouth
        draw.arc([(x - 4, body_y + 2), (x + 4, body_y + 8)], 0, 180, fill=(0, 0, 0, 255), width=2)
    else:
        # Small smile
        draw.arc([(x - 3, body_y + 3), (x + 3, body_y + 7)], 0, 180, fill=(*dark, 255), width=1)

    # Legs
    leg_anim = [0, 2, 0, -2][frame % 4] if state == "walking" else 0
    draw.line([(x - 5, body_y + 10), (x - 5 - leg_anim, body_y + 16)], fill=(*dark, 255), width=2)
    draw.line([(x + 5, body_y + 10), (x + 5 + leg_anim, body_y + 16)], fill=(*dark, 255), width=2)

    # Arms
    if state == "cheering":
        # Arms up!
        arm_wave = [0, -2, 0, 2][frame % 4]
        draw.line([(x - 10, body_y), (x - 16, body_y - 10 + arm_wave)], fill=(*dark, 255), width=2)
        draw.line([(x + 10, body_y), (x + 16, body_y - 10 - arm_wave)], fill=(*dark, 255), width=2)
    else:
        # Arms at sides
        arm_swing = [0, 1, 0, -1][frame % 4] if state == "walking" else 0
        draw.line([(x - 10, body_y - 2), (x - 12, body_y + 6 + arm_swing)], fill=(*dark, 255), width=2)
        draw.line([(x + 10, body_y - 2), (x + 12, body_y + 6 - arm_swing)], fill=(*dark, 255), width=2)

    # Antenna/tuft on top
    tuft_wave = [0, 1, 0, -1][frame % 4]
    draw.line([(x, body_y - 10), (x + tuft_wave, body_y - 16)], fill=(*dark, 255), width=2)
    draw.ellipse([(x - 2 + tuft_wave, body_y - 19), (x + 2 + tuft_wave, body_y - 15)], fill=(*light, 255))


def generate_creature_spritesheet(name, color, frame_size=48):
    """Generate a complete spritesheet for a creature."""
    creature_dir = CREATURES_DIR / name / "sprites" / "main"
    
    states = ["idle", "walking", "cheering"]
    frames_per_state = 4

    for state in states:
        state_dir = creature_dir / state
        state_dir.mkdir(parents=True, exist_ok=True)

        for frame in range(frames_per_state):
            img = Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))
            draw = ImageDraw.Draw(img)

            # Center the creature in the frame
            cx, cy = frame_size // 2, frame_size // 2 + 4

            draw_pixel_creature(draw, cx, cy, color, frame, state)

            # Save individual frame
            img.save(state_dir / f"{frame + 1}.png")

        print(f"Created: {state_dir} ({frames_per_state} frames)")


def generate_bubbles_creature():
    """Generate a blue bubble-themed creature called Bubbles."""
    generate_creature_spritesheet("Bubbles", (100, 180, 255))  # Light blue


def generate_sunny_creature():
    """Generate a yellow sun-themed creature called Sunny."""
    generate_creature_spritesheet("Sunny", (255, 220, 100))  # Sunny yellow


def generate_mossy_creature():
    """Generate a green nature-themed creature called Mossy."""
    generate_creature_spritesheet("Mossy", (120, 200, 120))  # Soft green


def main():
    print("=" * 50)
    print("ZenGarden Asset Generator")
    print("=" * 50)

    ensure_dirs()

    print("\n📸 Generating Backgrounds...")
    generate_background_garden()
    generate_background_desk()

    print("\n🐾 Generating Creatures...")
    generate_bubbles_creature()
    generate_sunny_creature()
    generate_mossy_creature()

    print("\n✅ Asset generation complete!")
    print(f"Assets saved to: {ASSETS_DIR}")


if __name__ == "__main__":
    main()
