# PDF export fonts

`NotoSansSC-Regular.ttf` is a static weight-400 instance of Google Fonts' Noto Sans SC variable font:

https://github.com/google/fonts/blob/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf

License: SIL Open Font License 1.1, included in `OFL.txt`. Copyright 2014–2021 Adobe, reserved font name Source.

Generated with fontTools 4.60.1:

```python
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
font = TTFont("NotoSansSC[wght].ttf")
instantiateVariableFont(font, {"wght": 400}, inplace=True).save("NotoSansSC-Regular.ttf")
```

Static font SHA256: `8d3ab552c1aa03ad0d752aef470474b9ce0a57ab1b76f67d115119479cb8203b`.

`NotoSans-Regular.ttf` is the unchanged hinted regular TTF from the [Noto Sans v2.015 release](https://github.com/notofonts/latin-greek-cyrillic/releases/tag/NotoSans-v2.015). It supplies additional Latin glyphs and combining marks to the PDF font stack. The SIL Open Font License 1.1 is included in `OFL-NotoSans.txt`.

SHA256: `478c558ea716033cd60c03438f628dfa75694dcf6b5f6d505a2f05fd2b4f3823`.
