const PRODUCTS = [
  {
    "id": "maru",
    "name": "MARÙ",
    "kind": "Сумка с короткой ручкой",
    "category": "Сумки",
    "shape": "С короткой ручкой",
    "summary": "Компактная форма, короткая ручка и широкий клапан. За карабины по бокам крепится регулируемый плечевой ремень.",
    "details": [
      [
        "Размер",
        "13,5 × 21 × 10 см"
      ],
      [
        "Материал",
        "Чёрная натуральная кожа"
      ],
      [
        "Ремень",
        "Регулируется по длине"
      ]
    ],
    "variants": [
      {
        "color": "Чёрный",
        "hue": "#29292A",
        "price": "17 900 ₽",
        "images": [
          "maru-studio.webp",
          "jpylcvh-1.webp",
          "maru-profile.webp",
          "jpylcvh-3.webp",
          "maru-hand-workshop.webp",
          "maru-front-model.webp",
          "maru-shoulder-workshop.webp"
        ]
      }
    ]
  },
  {
    "id": "bg",
    "cover": {"color": 1},
    "name": "BG",
    "kind": "Сумка-багет",
    "category": "Сумки",
    "shape": "Багеты",
    "summary": "Вытянутый силуэт и широкий ремень, который ложится на плечо. Внутри одно большое отделение и карман для мелочей.",
    "details": [
      [
        "Размер",
        "17 × 5 × 29 см"
      ],
      [
        "Внутри",
        "Одно отделение и карман"
      ],
      [
        "Комплектация",
        "Можно выбрать дополнительный съёмный ремень"
      ]
    ],
    "variants": [
      {
        "color": "Бежевый",
        "hue": "#B59C83",
        "price": "от 14 900 ₽",
        "images": [
          "dbhtliy-0.webp",
          "dbhtliy-1.webp"
        ]
      },
      {
        "color": "Белый",
        "hue": "#EFEDE5",
        "price": "от 14 900 ₽",
        "images": [
          "otgjjlm-0.webp",
          "otgjjlm-1.webp",
          "otgjjlm-2.webp",
          "otgjjlm-3.webp",
          "otgjjlm-4.webp"
        ]
      }
    ]
  },
  {
    "id": "kelly",
    "name": "KELLY",
    "kind": "Шоппер",
    "category": "Сумки",
    "shape": "Шопперы",
    "summary": "Открытый шоппер с короткими ручками. Внутри есть карман для мелочей и карабин для ключей.",
    "details": [
      [
        "Размер",
        "35 × 28 × 6 см"
      ],
      [
        "Длина ручек",
        "26 см"
      ],
      [
        "Съёмный ремень",
        "77 см"
      ],
      [
        "Внутри",
        "Без подкладки"
      ]
    ],
    "variants": [
      {
        "color": "Бежевый",
        "hue": "#C4AC96",
        "price": "11 900 ₽",
        "images": [
          "tdzrrbu-0.webp"
        ]
      }
    ]
  },
  {
    "id": "robbie",
    "name": "Robbie",
    "kind": "Сумка-планшет",
    "category": "Сумки",
    "shape": "Через плечо",
    "summary": "Плоская сумка с клапаном на двух магнитных кнопках. Ремень позволяет носить её на плече или через плечо.",
    "details": [
      [
        "Размер",
        "28 × 21 × 3 см"
      ],
      [
        "Внутри",
        "Отделение, карман на молнии и карман для мелочей"
      ],
      [
        "Ремень",
        "Регулируемый"
      ]
    ],
    "variants": [
      {
        "color": "Чёрный",
        "hue": "#29292A",
        "price": "13 900 ₽",
        "images": [
          "qjlnulz-0.webp",
          "qjlnulz-1.webp"
        ]
      }
    ]
  },
  {
    "id": "berta",
    "name": "Berta",
    "kind": "Поясная сумка",
    "category": "Сумки",
    "shape": "Поясные",
    "summary": "Сумка из натуральной кожи с магнитной кнопкой. Карман для небольших вещей расположен на задней стенке.",
    "details": [
      [
        "Материал",
        "Натуральная кожа"
      ],
      [
        "Застёжка",
        "Магнитная кнопка"
      ],
      [
        "Ремень",
        "Регулируемый"
      ]
    ],
    "variants": [
      {
        "color": "Чёрный",
        "hue": "#29292A",
        "price": "13 600 ₽",
        "images": [
          "xcgcqdu-0.webp",
          "xcgcqdu-1.webp",
          "xcgcqdu-2.webp"
        ]
      },
      {
        "color": "Белый",
        "hue": "#EEE8DE",
        "price": "13 600 ₽",
        "images": [
          "berta-white-1.webp",
          "berta-white-3.webp",
          "berta-white-2.webp",
          "berta-white-4.webp"
        ]
      },
      {
        "color": "VeryPery",
        "hue": "#767BC4",
        "price": "13 600 ₽",
        "images": [
          "berta-verypery-detail.webp",
          "berta-verypery-1.webp"
        ]
      }
    ]
  },
  {
    "id": "malika",
    "cover": {"shot": 4},
    "name": "Malika L",
    "kind": "Сумка через плечо",
    "category": "Сумки",
    "shape": "Через плечо",
    "summary": "Два отделения разделены карманом на молнии. Широкий ремень можно сменить на узкий, а на ручку повязать платок.",
    "details": [
      [
        "Размер",
        "25 × 9 × 21 см"
      ],
      [
        "Внутри",
        "Два отделения, карман и перегородка на молнии"
      ],
      [
        "Комплектация",
        "Два ремня и декоративный платок"
      ]
    ],
    "variants": [
      {
        "color": "Синий",
        "hue": "#3441A9",
        "price": "от 20 600 ₽",
        "images": [
          "nflvnya-0.webp",
          "nflvnya-1.webp",
          "nflvnya-2.webp",
          "nflvnya-3.webp",
          "nflvnya-4.webp",
          "nflvnya-5.webp"
        ]
      },
      {
        "color": "Рыжий",
        "hue": "#A95523",
        "price": "от 20 600 ₽",
        "images": [
          "malika-l-orange-front.webp",
          "malika-l-orange-interior.webp",
          "malika-l-orange-flap.webp",
          "malika-l-orange-straps.webp"
        ]
      }
    ]
  },
  {
    "id": "belt",
    "cover": {"color": 1},
    "name": "Ремень",
    "kind": "Кожаный ремень",
    "category": "Аксессуары",
    "shape": "Ремни",
    "summary": "Классический кожаный ремень с металлической пряжкой.",
    "details": [
      [
        "Материал",
        "Натуральная кожа"
      ]
    ],
    "variants": [
      {
        "color": "Бежевый",
        "hue": "#B59C83",
        "price": "5 900 ₽",
        "images": [
          "lpnejcv-0.webp"
        ]
      },
      {
        "color": "Чёрный",
        "hue": "#29292A",
        "price": "5 900 ₽",
        "images": [
          "qthkygl-1.webp",
          "qthkygl-0.webp"
        ]
      }
    ]
  },
  {
    "id": "case",
    "cover": {"shot": 2},
    "name": "Косметичка",
    "kind": "Косметичка с подкладкой",
    "category": "Аксессуары",
    "shape": "Косметички",
    "summary": "Компактная кожаная косметичка на молнии. Прямоугольное дно помогает поставить её на полку или стол.",
    "details": [
      [
        "Размер",
        "21 × 10 × 10 см"
      ],
      [
        "Материал",
        "Кожа"
      ],
      [
        "Внутри",
        "Подкладка"
      ]
    ],
    "variants": [
      {
        "color": "Чёрный",
        "hue": "#29292A",
        "price": "4 900 ₽",
        "images": [
          "hebzzzo-0.webp",
          "hebzzzo-2.webp",
          "hebzzzo-4.webp",
          "hebzzzo-1.webp"
        ]
      }
    ]
  },
  {
    "id": "ami",
    "name": "AMI",
    "kind": "Портмоне",
    "category": "Аксессуары",
    "shape": "Портмоне",
    "summary": "Три отделения для купюр, пять кармашков для карт и прозрачное окно для документов. Для мелочи есть карман на молнии.",
    "details": [
      [
        "Размер",
        "9 × 18,5 см"
      ],
      [
        "Толщина",
        "1,5–2 см"
      ],
      [
        "Внутри",
        "Отделения для купюр, карт, документов и мелочи"
      ]
    ],
    "variants": [
      {
        "color": "Чёрный",
        "hue": "#29292A",
        "price": "8 000 ₽",
        "images": [
          "qwqowiu-4.webp",
          "qwqowiu-0.webp",
          "qwqowiu-2.webp",
          "qwqowiu-3.webp",
          "qwqowiu-1.webp"
        ]
      },
      {
        "color": "Рыжий",
        "hue": "#955031",
        "price": "8 000 ₽",
        "images": [
          "eicikof-0.webp",
          "eicikof-1.webp",
          "eicikof-2.webp"
        ]
      }
    ]
  }
];
