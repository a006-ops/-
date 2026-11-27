import { Ingredient, IngredientCategory } from '../types/cocktail';

export const INGREDIENT_CATEGORIES: { id: IngredientCategory; label: string; sub: string }[] = [
  { id: 'spirit', label: '기주 · 스피릿', sub: '진, 위스키, 보드카, 럼, 데킬라' },
  { id: 'liqueur', label: '리큐르 · 베르무트', sub: '트리플 섹, 깔루아, 캄파리, 베르무트' },
  { id: 'mixer', label: '주스 · 시럽 · 믹서', sub: '시트러스, 심플 시럽, 토닉, 소다' },
  { id: 'bitters', label: '비터스 · 부재료', sub: '앙고스투라 비터스, 달걀 흰자, 민트' },
];

export const INGREDIENTS: Ingredient[] = [
  // Spirits
  { id: 'gin', nameKo: '드라이 진', nameEn: 'Dry Gin', category: 'spirit', examples: '비피터, 봄베이, 탱커레이' },
  { id: 'vodka', nameKo: '보드카', nameEn: 'Vodka', category: 'spirit', examples: '앱솔루트, 스미노프, 그레이구스' },
  { id: 'bourbon', nameKo: '버번 위스키', nameEn: 'Bourbon Whiskey', category: 'spirit', examples: '메이커스 마크, 와일드 터키, 짐빔' },
  { id: 'rye_whiskey', nameKo: '라이 위스키', nameEn: 'Rye Whiskey', category: 'spirit', examples: '불렛 라이, 리튼하우스' },
  { id: 'scotch_whiskey', nameKo: '스카치 위스키', nameEn: 'Scotch Whisky', category: 'spirit', examples: '조니워커 블랙, 몽키 숄더' },
  { id: 'white_rum', nameKo: '화이트 럼', nameEn: 'White Rum', category: 'spirit', examples: '바카디, 하바나 클럽 3년' },
  { id: 'dark_rum', nameKo: '다크 · 골드 럼', nameEn: 'Dark / Aged Rum', category: 'spirit', examples: '마이어스, 디플로마티코' },
  { id: 'tequila', nameKo: '테킬라 블랑코', nameEn: 'Tequila Blanco', category: 'spirit', examples: '호세 쿠엘보 실버, 에스폴론, 패트론' },
  { id: 'cognac', nameKo: '코냑 · 브랜디', nameEn: 'Cognac / Brandy', category: 'spirit', examples: '헤네시 VSOP, 레미 마틴' },

  // Liqueurs & Vermouths
  { id: 'triple_sec', nameKo: '트리플 섹 (쿠앵트로)', nameEn: 'Triple Sec / Cointreau', category: 'liqueur', examples: '쿠앵트로, 볼스 트리플 섹, 디카이퍼' },
  { id: 'kahlua', nameKo: '커피 리큐르 (깔루아)', nameEn: 'Coffee Liqueur', category: 'liqueur', examples: '깔루아, 미스터 블랙' },
  { id: 'campari', nameKo: '캄파리', nameEn: 'Campari', category: 'liqueur', examples: '캄파리' },
  { id: 'aperol', nameKo: '아페롤', nameEn: 'Aperol', category: 'liqueur', examples: '아페롤' },
  { id: 'sweet_vermouth', nameKo: '스위트 베르무트', nameEn: 'Sweet Vermouth', category: 'liqueur', examples: '마티니 로소, 친자노 로소, 안티카 포뮬라' },
  { id: 'dry_vermouth', nameKo: '드라이 베르무트', nameEn: 'Dry Vermouth', category: 'liqueur', examples: '노일리 프랫, 마티니 엑스트라 드라이' },
  { id: 'amaretto', nameKo: '아마레또', nameEn: 'Amaretto', category: 'liqueur', examples: '디사론노' },
  { id: 'maraschino', nameKo: '마라스키노 리큐르', nameEn: 'Maraschino Liqueur', category: 'liqueur', examples: '룩사르도 마라스키노' },
  { id: 'peach_schnapps', nameKo: '피치 트리 (복숭아 리큐르)', nameEn: 'Peach Schnapps', category: 'liqueur', examples: '디카이퍼 피치트리' },
  { id: 'blue_curacao', nameKo: '블루 큐라소', nameEn: 'Blue Curaçao', category: 'liqueur', examples: '볼스 블루 큐라소' },

  // Mixers, Juices, Syrups
  { id: 'lemon_juice', nameKo: '신선한 레몬 (주스)', nameEn: 'Fresh Lemon Juice', category: 'mixer', acidityNote: '구연산 중심의 부드럽고 둥근 산도' },
  { id: 'lime_juice', nameKo: '신선한 라임 (주스)', nameEn: 'Fresh Lime Juice', category: 'mixer', acidityNote: '날카롭고 청량한 고산도 시트러스' },
  { id: 'orange_juice', nameKo: '오렌지 주스', nameEn: 'Orange Juice', category: 'mixer' },
  { id: 'cranberry_juice', nameKo: '크랜베리 주스', nameEn: 'Cranberry Juice', category: 'mixer' },
  { id: 'pineapple_juice', nameKo: '파인애플 주스', nameEn: 'Pineapple Juice', category: 'mixer' },
  { id: 'grapefruit_juice', nameKo: '자몽 주스', nameEn: 'Grapefruit Juice', category: 'mixer' },
  { id: 'simple_syrup', nameKo: '설탕 시럽 (심플 시럽)', nameEn: 'Simple Syrup', category: 'mixer', brixNote: '1:1 비율 당도 (50 Brix)' },
  { id: 'grenadine', nameKo: '그레나딘 시럽', nameEn: 'Grenadine Syrup', category: 'mixer' },
  { id: 'tonic_water', nameKo: '토닉워터', nameEn: 'Tonic Water', category: 'mixer', brixNote: '약 9g/100ml 당분 및 퀴닌 쌉쌀함' },
  { id: 'soda_water', nameKo: '탄산수 (소다워터)', nameEn: 'Soda Water', category: 'mixer', brixNote: '당분 0g 무가당 탄산' },
  { id: 'ginger_beer', nameKo: '진저비어 · 진저에일', nameEn: 'Ginger Beer / Ale', category: 'mixer' },
  { id: 'cola', nameKo: '콜라', nameEn: 'Cola', category: 'mixer' },
  { id: 'prosecco', nameKo: '프로세코 (스파클링 와인)', nameEn: 'Prosecco / Sparkling Wine', category: 'mixer' },

  // Bitters & Pantry
  { id: 'angostura_bitters', nameKo: '앙고스투라 비터스', nameEn: 'Angostura Bitters', category: 'bitters', examples: '앙고스투라 아로마틱 비터스' },
  { id: 'orange_bitters', nameKo: '오렌지 비터스', nameEn: 'Orange Bitters', category: 'bitters', examples: '리건스, 앙고스투라 오렌지' },
  { id: 'espresso', nameKo: '에스프레소 (진한 커피)', nameEn: 'Fresh Espresso', category: 'bitters', examples: '에스프레소 1샷 또는 콜드브루 원액' },
  { id: 'milk_cream', nameKo: '우유 · 생크림', nameEn: 'Milk / Heavy Cream', category: 'bitters' },
  { id: 'egg_white', nameKo: '달걀 흰자 (아쿠아파바)', nameEn: 'Egg White', category: 'bitters' },
  { id: 'mint_leaves', nameKo: '신선한 민트 잎', nameEn: 'Fresh Mint Leaves', category: 'bitters' },
];

export const INGREDIENT_MAP: Record<string, Ingredient> = Object.fromEntries(
  INGREDIENTS.map((item) => [item.id, item])
);

// Exact inventory from the user's consultation brief
export const SAMPLE_SHELF_IDS: string[] = [
  'gin',
  'vodka',
  'bourbon',
  'triple_sec',
  'kahlua',
  'lemon_juice',
  'simple_syrup',
  'tonic_water',
  'cola',
  'angostura_bitters',
];

export const MINIMAL_STARTER_IDS: string[] = [
  'gin',
  'bourbon',
  'lemon_juice',
  'simple_syrup',
  'tonic_water',
  'angostura_bitters',
];
