import type { SupportedCrop } from '../types';

export interface CropAgronomyGuide {
  crop: SupportedCrop;
  botanicalName: string;
  optimalTempRange: string;
  optimalHumidityRange: string;
  commonDiseases: string[];
  criticalWeatherTrigger: string;
  protectionRecommendations: string[];
  projectedYieldGainWithEarlyDetection: string;
}

export const SUPPORTED_CROPS: SupportedCrop[] = [
  'Tomato',
  'Potato',
  'Rice',
  'Maize',
  'Cotton',
  'Apple',
  'Grape',
];

export const CROP_AGRONOMY_GUIDES: Record<SupportedCrop, CropAgronomyGuide> = {
  Tomato: {
    crop: 'Tomato',
    botanicalName: 'Solanum lycopersicum',
    optimalTempRange: '20°C – 28°C',
    optimalHumidityRange: '60% – 75%',
    commonDiseases: ['Early Blight', 'Late Blight', 'Bacterial Spot', 'Septoria Leaf Spot', 'Yellow Leaf Curl Virus'],
    criticalWeatherTrigger: 'Humidity above 80% combined with 18°C–25°C promotes rapid Late Blight sporulation.',
    protectionRecommendations: [
      'Use drip irrigation instead of overhead watering to keep lower foliage dry.',
      'Prune lower suckers up to 30 cm above soil line for better air circulation.',
      'Apply preventive copper hydroxide or Trichoderma viride before rainy spells.',
      'Remove and burn infected lower leaves immediately to halt spore dispersal.',
    ],
    projectedYieldGainWithEarlyDetection: 'Up to 32% yield preservation when treated at Stage 1 lesions',
  },
  Potato: {
    crop: 'Potato',
    botanicalName: 'Solanum tuberosum',
    optimalTempRange: '15°C – 22°C',
    optimalHumidityRange: '65% – 80%',
    commonDiseases: ['Late Blight', 'Early Blight', 'Black Scurf', 'Leaf Roll Virus'],
    criticalWeatherTrigger: 'Cool nights (12°C–18°C) with persistent fog or drizzle trigger Late Blight within 72 hours.',
    protectionRecommendations: [
      'Hill soil firmly around stems to shield developing tubers from foliar spore wash.',
      'Plant certified disease-free seed tubers and avoid volunteer potato weeds.',
      'Monitor low-lying field depressions first during morning dew.',
      'Rotate with non-solanaceous crops such as maize or legumes every 3 seasons.',
    ],
    projectedYieldGainWithEarlyDetection: 'Up to 38% tuber loss prevented during peak monsoon humidity',
  },
  Rice: {
    crop: 'Rice',
    botanicalName: 'Oryza sativa',
    optimalTempRange: '22°C – 32°C',
    optimalHumidityRange: '70% – 85%',
    commonDiseases: ['Rice Blast', 'Brown Spot', 'Bacterial Leaf Blight', 'Sheath Blight'],
    criticalWeatherTrigger: 'Continuous leaf wetness (>10 hours) and high nitrogen favor Rice Blast diamond lesions.',
    protectionRecommendations: [
      'Split nitrogen fertilizer applications rather than applying heavy single doses.',
      'Maintain intermittent shallow drainage where possible during overcast weeks.',
      'Use silicon-enriched soil amendments to strengthen leaf epidermal cell walls.',
      'Scout nursery beds weekly before transplanting seedlings to main paddies.',
    ],
    projectedYieldGainWithEarlyDetection: 'Up to 28% grain weight protection prior to panicle emergence',
  },
  Maize: {
    crop: 'Maize',
    botanicalName: 'Zea mays',
    optimalTempRange: '21°C – 30°C',
    optimalHumidityRange: '55% – 75%',
    commonDiseases: ['Northern Corn Leaf Blight', 'Common Rust', 'Gray Leaf Spot', 'Southern Leaf Blight'],
    criticalWeatherTrigger: 'Warm humid nights (>75% RH) with heavy morning dew accelerate Gray Leaf Spot spread.',
    protectionRecommendations: [
      'Select locally adapted hybrids with resistance to Northern Corn Leaf Blight.',
      'Incorporate or shred post-harvest stalk residue to reduce overwintering inoculum.',
      'Scout upper ear leaves at tasseling stage; protect the top 3 leaves above the ear.',
      'Avoid excessive plant density in humid valley fields.',
    ],
    projectedYieldGainWithEarlyDetection: 'Up to 24% cob fill retention through targeted mid-season intervention',
  },
  Cotton: {
    crop: 'Cotton',
    botanicalName: 'Gossypium hirsutum',
    optimalTempRange: '24°C – 34°C',
    optimalHumidityRange: '50% – 70%',
    commonDiseases: ['Bacterial Blight', 'Alternaria Leaf Spot', 'Verticillium Wilt', 'Leaf Curl Virus'],
    criticalWeatherTrigger: 'Wind-driven rain splashes spread angular Bacterial Blight across cotton canopies.',
    protectionRecommendations: [
      'Control whitefly vectors early using yellow sticky traps and neem-based sprays.',
      'Avoid mechanical field operations while foliage is wet with morning dew.',
      'Ensure balanced potassium nutrition to strengthen boll and leaf resistance.',
      'Destroy old cotton stalks promptly after final harvest picking.',
    ],
    projectedYieldGainWithEarlyDetection: 'Up to 26% lint quality and boll retention improvement',
  },
  Apple: {
    crop: 'Apple',
    botanicalName: 'Malus domestica',
    optimalTempRange: '16°C – 24°C',
    optimalHumidityRange: '55% – 75%',
    commonDiseases: ['Apple Scab', 'Cedar Apple Rust', 'Black Rot', 'Powdery Mildew'],
    criticalWeatherTrigger: 'Spring rainfall at 15°C–22°C triggers primary Apple Scab ascospore discharge.',
    protectionRecommendations: [
      'Prune orchard canopies annually to open central airflow and speed leaf drying.',
      'Mulch or shred fallen autumn leaves to eliminate overwintering scab fungi.',
      'Inspect young flower cluster leaves immediately after spring rain events.',
      'Remove nearby juniper hosts if Cedar Apple Rust recurs each season.',
    ],
    projectedYieldGainWithEarlyDetection: 'Up to 35% marketable fruit grade preservation',
  },
  Grape: {
    crop: 'Grape',
    botanicalName: 'Vitis vinifera',
    optimalTempRange: '18°C – 30°C',
    optimalHumidityRange: '50% – 70%',
    commonDiseases: ['Black Rot', 'Downy Mildew', 'Esca (Black Measles)', 'Leaf Blight'],
    criticalWeatherTrigger: 'Warm rain showers (>10mm) followed by humid nights trigger rapid Downy Mildew oil spots.',
    protectionRecommendations: [
      'Conduct timely shoot positioning and leaf pulling around the fruit cluster zone.',
      'Remove mummified berries from trellises before spring bud break.',
      'Apply sulfur or potassium bicarbonate early when Powdery Mildew pressure rises.',
      'Inspect undersides of mid-canopy leaves for white downy sporulation after rain.',
    ],
    projectedYieldGainWithEarlyDetection: 'Up to 30% cluster quality protection before veraison',
  },
};

export interface SampleLeafPreset {
  id: string;
  label: string;
  cropHint: SupportedCrop;
  imagePath: string;
  caption: string;
}

export const SAMPLE_LEAF_PRESETS: SampleLeafPreset[] = [
  {
    id: 'sample-healthy-tomato',
    label: 'Healthy Tomato Leaf',
    cropHint: 'Tomato',
    imagePath: '/src/assets/images/crop_healthy_tomato_leaf_1796104930223.jpg',
    caption: 'Healthy control specimen',
  },
  {
    id: 'sample-blight-tomato',
    label: 'Tomato Early Blight',
    cropHint: 'Tomato',
    imagePath: '/src/assets/images/crop_early_blight_sample_1796104930348.jpg',
    caption: 'Concentric necrotic lesions',
  },
  {
    id: 'sample-blast-rice',
    label: 'Rice Leaf Blast',
    cropHint: 'Rice',
    imagePath: '/src/assets/images/crop_rice_leaf_blast_1796104930791.jpg',
    caption: 'Diamond-shaped fungal spots',
  },
];

export const PLATFORM_IMAGERY = {
  heroField: '/src/assets/images/hero_precision_agriculture_1796104930645.jpg',
  fieldSpecialist: '/src/assets/images/farmer_field_monitoring_1796104930757.jpg',
  healthyLeaf: '/src/assets/images/crop_healthy_tomato_leaf_1796104930223.jpg',
  blightLeaf: '/src/assets/images/crop_early_blight_sample_1796104930348.jpg',
  riceBlastLeaf: '/src/assets/images/crop_rice_leaf_blast_1796104930791.jpg',
};
