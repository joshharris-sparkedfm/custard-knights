"""Pack the nine Long Night cookbooks into one 3 x 3 sheet for the game."""
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[2]
sheet=Image.new('RGBA',(1536,1536))
for n in range(9):
    cell=Image.open(root/f'build/chapel/night/{n}.png').convert('RGBA')
    assert cell.size==(512,512) and cell.getbbox(),n
    sheet.paste(cell,(512*(n%3),512*(n//3)))
sheet.save(root/'game/night-recipes.webp',quality=90,method=6)
