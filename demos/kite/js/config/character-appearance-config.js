/**
 * Shared asset lists used to build and persist generated character appearances.
 *
 * Components use these paths only to render sprite layers. Services use the same
 * lists to generate stable random indices without depending on UI components.
 */
export const MUG_VIOLET_FRAMES = Object.freeze([
  '../../Assets/_Images/EventAnimations/Mug_V/Mug_V1.png',
  '../../Assets/_Images/EventAnimations/Mug_V/Mug_V2.png',
  '../../Assets/_Images/EventAnimations/Mug_V/Mug_V3.png',
  '../../Assets/_Images/EventAnimations/Mug_V/Mug_V4.png'
]);

export const KITE2_SKIN_SPRITES = Object.freeze([
  '../../Assets/_Images/Character/HeadImages/Head_1/Head_1_a.png',
  '../../Assets/_Images/Character/HeadImages/Head_1/Head_1_b.png',
  '../../Assets/_Images/Character/HeadImages/Head_1/Head_1_c.png',
  '../../Assets/_Images/Character/HeadImages/Head_1/Head_1_d.png',
  '../../Assets/_Images/Character/HeadImages/Head_2/Head_2_a.png',
  '../../Assets/_Images/Character/HeadImages/Head_2/Head_2_b.png',
  '../../Assets/_Images/Character/HeadImages/Head_2/Head_2_c.png',
  '../../Assets/_Images/Character/HeadImages/Head_2/Head_2_d.png'
]);

export const KITE2_SKIN_HAND_COLOR_INDEX = Object.freeze([0, 1, 2, 3, 0, 1, 2, 3]);

export const ELTERN_APPEARANCE_OPTIONS = Object.freeze({
  skinSprites: KITE2_SKIN_SPRITES,
  mutter: Object.freeze({
    hairSprites: Object.freeze([
      '../../Assets/_Images/Character/HairImages/Eltern/Mutter/Mutter_Hair_1.png',
      '../../Assets/_Images/Character/HairImages/Eltern/Mutter/Mutter_Hair_2.png',
      '../../Assets/_Images/Character/HairImages/Eltern/Mutter/Mutter_Hair_3.png',
      '../../Assets/_Images/Character/HairImages/Eltern/Mutter/Mutter_Hair_4.png'
    ]),
    clothesSprites: Object.freeze([
      '../../Assets/_Images/Character/ClothesImages/Eltern/Mutter/Mutter_Clothes_1.png',
      '../../Assets/_Images/Character/ClothesImages/Eltern/Mutter/Mutter_Clothes_2.png',
      '../../Assets/_Images/Character/ClothesImages/Eltern/Mutter/Mutter_Clothes_3.png',
      '../../Assets/_Images/Character/ClothesImages/Eltern/Mutter/Mutter_Clothes_4.png'
    ]),
    handSprites: Object.freeze([
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Eltern/Mutter/Mutter_Hands_2_a.png']),
      Object.freeze([
        '../../Assets/_Images/Character/HandsImages/Eltern/Mutter/Mutter_Hands_1_b.png',
        '../../Assets/_Images/Character/HandsImages/Eltern/Mutter/Mutter_Hands_4_b.png'
      ]),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Eltern/Mutter/Mutter_Hands_3_c.png']),
      Object.freeze([])
    ]),
    glassesSprites: Object.freeze([])
  }),
  vater: Object.freeze({
    hairSprites: Object.freeze([
      '../../Assets/_Images/Character/HairImages/Eltern/Vater/Vater_Hair_1.png',
      '../../Assets/_Images/Character/HairImages/Eltern/Vater/Vater_Hair_2.png',
      '../../Assets/_Images/Character/HairImages/Eltern/Vater/Vater_Hair_3.png',
      '../../Assets/_Images/Character/HairImages/Eltern/Vater/Vater_Hair_4.png'
    ]),
    clothesSprites: Object.freeze([
      '../../Assets/_Images/Character/ClothesImages/Eltern/Vater/Vater_Clothes_1.png',
      '../../Assets/_Images/Character/ClothesImages/Eltern/Vater/Vater_Clothes_2.png',
      '../../Assets/_Images/Character/ClothesImages/Eltern/Vater/Vater_Clothes_3.png',
      '../../Assets/_Images/Character/ClothesImages/Eltern/Vater/Vater_Clothes_4.png'
    ]),
    handSprites: Object.freeze([]),
    glassesSprites: Object.freeze(['../../Assets/_Images/Character/GlassesImages/Glasses.png'])
  })
});

export const ELTERN_SKIN_HAND_COLOR_INDEX = KITE2_SKIN_HAND_COLOR_INDEX;

export const STORY_CHARACTER_APPEARANCE_OPTIONS = Object.freeze({
  'honorar-kundin': Object.freeze({
    skinSprites: KITE2_SKIN_SPRITES,
    hairSprites: Object.freeze([
      '../../Assets/_Images/Character/HairImages/Honorar/Honorar_Hair_1.png',
      '../../Assets/_Images/Character/HairImages/Honorar/Honorar_Hair_2.png',
      '../../Assets/_Images/Character/HairImages/Honorar/Honorar_Hair_3.png'
    ]),
    clothesSprites: Object.freeze([
      '../../Assets/_Images/Character/ClothesImages/Honorar/Honorar_Clothes_1.png',
      '../../Assets/_Images/Character/ClothesImages/Honorar/Honorar_Clothes_2.png',
      '../../Assets/_Images/Character/ClothesImages/Honorar/Honorar_Clothes_3.png',
      '../../Assets/_Images/Character/ClothesImages/Honorar/Honorar_Clothes_4.png'
    ]),
    handSprites: Object.freeze([]),
    glassesSprites: Object.freeze([])
  }),
  investor: Object.freeze({
    skinSprites: KITE2_SKIN_SPRITES,
    hairSprites: Object.freeze([
      '../../Assets/_Images/Character/HairImages/Investor/Investor_Hair_1.png',
      '../../Assets/_Images/Character/HairImages/Investor/Investor_Hair_2.png',
      '../../Assets/_Images/Character/HairImages/Investor/Investor_Hair_3.png',
      '../../Assets/_Images/Character/HairImages/Investor/Investor_Hair_4.png'
    ]),
    clothesSprites: Object.freeze([
      '../../Assets/_Images/Character/ClothesImages/Investor/Investor_Clothes_1.png',
      '../../Assets/_Images/Character/ClothesImages/Investor/Investor_Clothes_2.png',
      '../../Assets/_Images/Character/ClothesImages/Investor/Investor_Clothes_3.png',
      '../../Assets/_Images/Character/ClothesImages/Investor/Investor_Clothes_4.png'
    ]),
    handSprites: Object.freeze([
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Investor/Investor_Hands_a.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Investor/Investor_Hands_b.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Investor/Investor_Hands_c.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Investor/Investor_Hands_d.png'])
    ]),
    glassesSprites: Object.freeze([])
  }),
  'bank-sachbearbeiter': Object.freeze({
    skinSprites: KITE2_SKIN_SPRITES,
    hairSprites: Object.freeze([
      '../../Assets/_Images/Character/HairImages/Bank/Bank_Hair_1.png',
      '../../Assets/_Images/Character/HairImages/Bank/Bank_Hair_2.png',
      '../../Assets/_Images/Character/HairImages/Bank/Bank_Hair_3.png',
      '../../Assets/_Images/Character/HairImages/Bank/Bank_Hair_4.png'
    ]),
    clothesSprites: Object.freeze([
      '../../Assets/_Images/Character/ClothesImages/Bank/Bank_Clothes_1.png',
      '../../Assets/_Images/Character/ClothesImages/Bank/Bank_Clothes_2.png',
      '../../Assets/_Images/Character/ClothesImages/Bank/Bank_Clothes_3.png',
      '../../Assets/_Images/Character/ClothesImages/Bank/Bank_Clothes_4.png'
    ]),
    handSprites: Object.freeze([
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Bank/Bank_Hands_a.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Bank/Bank_Hands_b.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Bank/Bank_Hands_c.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Bank/Bank_Hands_d.png'])
    ]),
    glassesSprites: Object.freeze([])
  }),
  notarin: Object.freeze({
    skinSprites: KITE2_SKIN_SPRITES,
    hairSprites: Object.freeze([
      '../../Assets/_Images/Character/HairImages/Notarin/Notarin_Hair_1.png',
      '../../Assets/_Images/Character/HairImages/Notarin/Notarin_Hair_2.png',
      '../../Assets/_Images/Character/HairImages/Notarin/Notarin_Hair_3.png',
      '../../Assets/_Images/Character/HairImages/Notarin/Notarin_Hair_4.png'
    ]),
    clothesSprites: Object.freeze([
      '../../Assets/_Images/Character/ClothesImages/Notarin/Notarin_Clothes_1.png',
      '../../Assets/_Images/Character/ClothesImages/Notarin/Notarin_Clothes_2.png',
      '../../Assets/_Images/Character/ClothesImages/Notarin/Notarin_Clothes_3.png',
      '../../Assets/_Images/Character/ClothesImages/Notarin/Notarin_Clothes_4.png'
    ]),
    handSprites: Object.freeze([]),
    glassesSprites: Object.freeze([])
  }),
  'presse-journalistin': Object.freeze({
    skinSprites: KITE2_SKIN_SPRITES,
    hairSprites: Object.freeze([
      '../../Assets/_Images/Character/HairImages/Presse/Presse_Hair_1.png',
      '../../Assets/_Images/Character/HairImages/Presse/Presse_Hair_2.png',
      '../../Assets/_Images/Character/HairImages/Presse/Presse_Hair_3.png',
      '../../Assets/_Images/Character/HairImages/Presse/Presse_Hair_4.png'
    ]),
    clothesSprites: Object.freeze([
      '../../Assets/_Images/Character/ClothesImages/Presse/Presse_Clothes_1.png',
      '../../Assets/_Images/Character/ClothesImages/Presse/Presse_Clothes_2.png',
      '../../Assets/_Images/Character/ClothesImages/Presse/Presse_Clothes_3.png',
      '../../Assets/_Images/Character/ClothesImages/Presse/Presse_Clothes_4.png'
    ]),
    handSprites: Object.freeze([
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Presse/Presse_Hands_1.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Presse/Presse_Hands_2.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Presse/Presse_Hands_3.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Presse/Presse_Hands_4.png'])
    ]),
    glassesSprites: Object.freeze([])
  }),
  vermieter: Object.freeze({
    skinSprites: KITE2_SKIN_SPRITES,
    hairSprites: Object.freeze([
      '../../Assets/_Images/Character/HairImages/Vermieter/Vermieter_Hair_1.png',
      '../../Assets/_Images/Character/HairImages/Vermieter/Vermieter_Hair_2.png',
      '../../Assets/_Images/Character/HairImages/Vermieter/Vermieter_Hair_3.png',
      '../../Assets/_Images/Character/HairImages/Vermieter/Vermieter_Hair_4.png'
    ]),
    clothesSprites: Object.freeze([
      '../../Assets/_Images/Character/ClothesImages/Vermieter/Vermieter_Clothes_1.png',
      '../../Assets/_Images/Character/ClothesImages/Vermieter/Vermieter_Clothes_2.png',
      '../../Assets/_Images/Character/ClothesImages/Vermieter/Vermieter_Clothes_3.png',
      '../../Assets/_Images/Character/ClothesImages/Vermieter/Vermieter_Clothes_4.png'
    ]),
    handSprites: Object.freeze([
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Vermieter/Vermieter_Hands_a.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Vermieter/Vermieter_Hands_b.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Vermieter/Vermieter_Hands_c.png']),
      Object.freeze(['../../Assets/_Images/Character/HandsImages/Vermieter/Vermieter_Hands_d.png'])
    ]),
    glassesSprites: Object.freeze([])
  })
});
