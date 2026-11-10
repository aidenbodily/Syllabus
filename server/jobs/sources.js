import { setTimeout as delay } from 'node:timers/promises';
import { providerFields } from './providerFields.js';
import { parseKeryx } from './studentLists.js';
import { isInternship } from './levels.js';
import {
  hasUSStateSuffix,
  namesForeignCountry,
  normalizeLocation,
  stateCodes,
} from './location.js';

// Fixed public endpoints only. User input never becomes an upstream URL.
const boards = [
  ['greenhouse', 'stripe', 'Stripe'],
  ['greenhouse', 'cloudflare', 'Cloudflare'],
  ['greenhouse', 'duolingo', 'Duolingo'],
  ['greenhouse', 'natera', 'Natera'],
  ['greenhouse', 'ginkgobioworks', 'Ginkgo Bioworks'],
  ['greenhouse', 'robinhood', 'Robinhood'],
  ['greenhouse', 'figma', 'Figma'],
  ['greenhouse', 'datadog', 'Datadog'],
  ['greenhouse', 'rocketlab', 'Rocket Lab'],
  ['greenhouse', 'astranis', 'Astranis'],
  ['greenhouse', 'toast', 'Toast'],
  ['greenhouse', 'recursionpharmaceuticals', 'Recursion'],
  ['greenhouse', 'redwoodmaterials', 'Redwood Materials'],
  ['greenhouse', 'pinterest', 'Pinterest'],
  ['greenhouse', 'lyft', 'Lyft'],
  ['greenhouse', 'doordashusa', 'DoorDash'],
  ['greenhouse', 'verkada', 'Verkada'],
  ['greenhouse', 'roblox', 'Roblox'],
  ['greenhouse', 'samsara', 'Samsara'],
  ['greenhouse', 'mongodb', 'MongoDB'],
  ['greenhouse', 'rubrik', 'Rubrik'],
  ['greenhouse', 'affirm', 'Affirm'],
  ['greenhouse', 'sofi', 'SoFi'],
  ['greenhouse', 'block', 'Block'],
  ['greenhouse', 'coinbase', 'Coinbase'],
  ['greenhouse', 'oscar', 'Oscar Health'],
  ['greenhouse', 'scaleai', 'Scale AI'],
  ['greenhouse', 'imc', 'IMC'],
  ['greenhouse', 'point72', 'Point72'],
  ['greenhouse', 'neuralink', 'Neuralink'],
  ['greenhouse', 'relativity', 'Relativity Space'],
  ['greenhouse', 'togetherai', 'Together AI'],
  ['lever', 'spotify', 'Spotify'],
  ['lever', 'palantir', 'Palantir'],
  ['lever', 'shieldai', 'Shield AI'],
  ['lever', 'cfsenergy', 'Commonwealth Fusion Systems'],
  ['ashby', 'ramp', 'Ramp'],
  ['ashby', 'notion', 'Notion'],
  ['ashby', 'sentry', 'Sentry'],
  ['ashby', 'perplexity', 'Perplexity'],
  ['ashby', 'decagon', 'Decagon'],
  ['ashby', '1password', '1Password'],
  ['ashby', 'semgrep', 'Semgrep'],
  ['greenhouse', 'beamtherapeutics', 'Beam Therapeutics'],
  ['greenhouse', 'databricks', 'Databricks'],
  ['greenhouse', 'stokespacetechnologies', 'Stoke Space'],
  ['greenhouse', 'vast', 'Vast'],
  ['greenhouse', 'oklo', 'Oklo'],
  ['greenhouse', 'waymo', 'Waymo'],
  ['greenhouse', 'keepersecurity', 'Keeper Security'],
  ['greenhouse', 'chainguard', 'Chainguard'],
  ['greenhouse', 'epicgames', 'Epic Games'],
  ['greenhouse', 'riotgames', 'Riot Games'],
  ['lever', 'belvederetrading', 'Belvedere Trading'],
  ['ashby', 'cohere', 'Cohere'],
  ['ashby', 'modal', 'Modal'],
  ['ashby', 'physicalintelligence', 'Physical Intelligence'],
  ['ashby', 'clickhouse', 'ClickHouse'],
  ['ashby', 'sierra', 'Sierra'],
  ['ashby', 'fizz', 'Fizz'],
  ['ashby', 'aurora-operations-inc', 'Aurora Innovation'],
  ['ashby', 'applied', 'Applied Intuition'],
  ['greenhouse', 'anc', 'ARCO National Holdings'],
  ['greenhouse', 'bgeinc', 'BGE, Inc.'],
  ['greenhouse', 'drweng', 'DRW'],
  ['greenhouse', 'generalmatter', 'General Matter'],
  ['greenhouse', 'hyannisportresearch', 'HPR (Hyannis Port Research)'],
  ['greenhouse', 'idmeuniversityrecruiting', 'ID.me'],
  ['greenhouse', 'schonfeld', 'Schonfeld'],
  // Multi-field employers: public service, media, arts, education, health and sport.
  ['greenhouse', 'acluinternships', 'ACLU Internships'],
  ['greenhouse', 'thenewyorktimes', 'The New York Times'],
  ['greenhouse', 'methodcommunications', 'Method Communications'],
  ['greenhouse', 'fgsglobal', 'FGS Global'],
  ['greenhouse', 'rtwinstitute', 'RTW Institute'],
  ['greenhouse', 'amorepacificusinc', 'AMOREPACIFIC US'],
  ['greenhouse', 'powerdigitalmarketing', 'Power Digital'],
  ['greenhouse', 'gameseven', 'Game Seven'],
  ['greenhouse', 'themjcos', 'The MJ Companies'],
  ['greenhouse', 'ecjobb', 'CarGurus Early Careers'],
  ['greenhouse', 'nex', 'Nex'],
  ['greenhouse', 'environmentalscienceassociates', 'Environmental Science Associates'],
  ['greenhouse', 'compeerfinancial', 'Compeer Financial'],
  ['greenhouse', 'monumentalsports', 'Monumental Sports & Entertainment'],
  ['greenhouse', 'fccincinnati', 'FC Cincinnati'],
  [
    'greenhouse',
    'centerforstrategicandinternationalstudiesinc',
    'Center for Strategic and International Studies',
  ],
  ['greenhouse', 'excelsportsmanagement', 'Excel Sports Management'],
  ['greenhouse', 'majorleaguebaseball', 'Major League Baseball'],
  ['lever', 'standtogether', 'Stand Together'],
  ['lever', 'sfmoma', 'San Francisco Museum of Modern Art'],
  // Media, arts, advocacy, consulting and business roles found in the Nov 6 sweep.
  ['greenhouse', 'hearst', 'Hearst'],
  ['greenhouse', 'sothebys', "Sotheby's"],
  ['greenhouse', 'ogilvy', 'Ogilvy'],
  ['greenhouse', 'teneo', 'Teneo'],
  ['greenhouse', 'aegworldwide', 'AEG'],
  ['greenhouse', 'later', 'Later'],
  ['greenhouse', 'seatgeek', 'SeatGeek'],
  ['greenhouse', 'roku', 'Roku'],
  ['greenhouse', 'charlesriverassociates', 'Charles River Associates'],
  ['greenhouse', 'bridgewater89', 'Bridgewater'],
  ['greenhouse', 'gusto', 'Gusto'],
  ['lever', 'sierraclub', 'Sierra Club'],
  ['lever', 'emilyslist', "EMILY's List"],
  ['lever', 'metopera', 'Metropolitan Opera'],
  ['lever', 'theathletic', 'The Athletic'],
  ['lever', 'matchgroup', 'Match Group'],
  ['ashby', 'amplify', 'Amplify'],
  ['ashby', 'patreon', 'Patreon'],
  ['ashby', 'headway', 'Headway'],
];
// Unfiltered Himalayas pages fill with tech roles; field queries reach other majors.
const himalayasFields = [
  'marketing',
  'communications',
  'journalism',
  'writing',
  'design',
  'education',
  'healthcare',
  'public health',
  'mental health',
  'social work',
  'nonprofit',
  'policy',
  'government',
  'legal',
  'finance',
  'accounting',
  'human resources',
  'sales',
  'hospitality',
  'supply chain',
  'environmental',
  'sports',
];
const smartBoards = [
  ['AbbVie', 'AbbVie'],
  ['BoschGroup', 'Bosch'],
  ['NBCUniversal3', 'NBCUniversal'],
  ['AECOM2', 'AECOM'],
  ['WesternDigital', 'Western Digital'],
  ['ServiceNow', 'ServiceNow'],
  ['Eurofins', 'Eurofins'],
  ['RenesasElectronics', 'Renesas Electronics'],
  ['SGS', 'SGS'],
  ['Ramboll3', 'Ramboll'],
  ['Continental', 'Continental'],
  ['Expeditors', 'Expeditors'],
  ['VeoliaEnvironnementSA', 'Veolia'],
  ['Intuitive', 'Intuitive'],
  ['FortuneBrands', 'Fortune Brands'],
  ['TheWonderfulCompany', 'The Wonderful Company'],
  ['AveryDennison', 'Avery Dennison'],
  ['CoffmanEngineersInc', 'Coffman Engineers, Inc.'],
  ['EgisGroup', 'Egis Group'],
  ['CRB', 'CRB'],
  ['LLNL', 'Lawrence Livermore National Laboratory (LLNL)'],
  ['NorthwesternMedicine', 'Northwestern Medicine'],
  ['Equinox', 'Equinox'],
  ['SyngentaGroup', 'Syngenta Group'],
  ['SierraClub', 'Sierra Club'],
];
// Workday career sites: [tenant, data center, site, company, country]. Their
// public search JSON is what the career page itself calls; each site's robots.txt
// allows it. Chosen from a Nov 6 sweep for US non-technical internships. Country
// is the site's own US filter name, 'us' for sites that only listed US places,
// or absent for mixed sites, whose unclear rows read posting details.
const workdayBoards = [
  ['highmarkhealth', 'wd1', 'highmark', 'Highmark Health', 'us'],
  ['travelers', 'wd5', 'External', 'Travelers', 'locationCountry'],
  ['axos', 'wd5', 'Axos', 'Axos Bank', 'locationCountry'],
  ['theirc', 'wd1', 'External_Careers', 'International Rescue Committee', 'us'],
  ['smucker', 'wd5', 'US_External_Careers', 'The J.M. Smucker Co.', 'locationCountry'],
  ['werner', 'wd501', 'werner', 'Werner Enterprises', 'us'],
  ['rb', 'wd5', 'FRS', 'Federal Reserve System', 'us'],
  ['aba', 'wd1', 'aba', 'American Bankers Association', 'us'],
  ['chrobinson', 'wd5', 'CHRobinson', 'C.H. Robinson', 'locationCountry'],
  ['baird', 'wd1', 'careers', 'Baird'],
  ['cardinalhealth', 'wd1', 'EXT', 'Cardinal Health'],
  ['walmart', 'wd504', 'WalmartExternal', 'Walmart', 'locationCountry'],
  ['ryan', 'wd1', 'Students-Graduates', 'Ryan'],
  ['cibc', 'wd3', 'search', 'CIBC', 'Country'],
  ['icf', 'wd5', 'icfexternal_career_site', 'ICF', 'locationCountry'],
  ['standoutforgood', 'wd12', 'StandOutForGood', 'Stand Out For Good', 'us'],
  ['thehartford', 'wd5', 'Careers_External', 'The Hartford', 'locationCountry'],
  ['hyvee', 'wd1', 'HyVeeCareers', 'Hy-Vee', 'us'],
  ['gaig', 'wd1', 'GAIG_External', 'Great American Insurance Group', 'us'],
  ['aoins', 'wd5', 'AutoOwners', 'Auto-Owners Insurance', 'us'],
  ['slihrms', 'wd3', 'careers', 'AtkinsRéalis', 'Location_Country'],
  ['aep', 'wd1', 'AEPCareerSite', 'American Electric Power', 'us'],
  ['qtsdatacenters', 'wd5', 'qts', 'QTS Data Centers'],
  ['wattswater', 'wd5', 'Intern-External', 'Watts Water Technologies', 'Location_Country'],
  ['hntb', 'wd5', 'hntb_university_careers', 'HNTB', 'locationCountry'],
  ['3m', 'wd1', 'Search', '3M'],
  ['entegris', 'wd1', 'entegriscareers', 'Entegris'],
  [
    'heidelbergmaterials',
    'wd3',
    'global_hm_career_site',
    'Heidelberg Materials',
    'locationCountry',
  ],
  ['vizient', 'wd1', 'Vizient_Careers', 'Vizient', 'us'],
  ['cvshealth', 'wd1', 'CVS_Health_Careers', 'CVS Health', 'us'],
  ['brunswick', 'wd1', 'search', 'Brunswick Corporation'],
  ['elanco', 'wd5', 'External_Career', 'Elanco', 'locationCountry'],
  ['uline', 'wd1', 'Uline_Careers', 'Uline', 'us'],
  ['ttc', 'wd1', 'Toro_External_Careers', 'The Toro Company'],
  ['zekelman', 'wd12', 'Careers', 'Zekelman Industries', 'locationCountry'],
  ['ebi', 'wd5', 'ebicareers', 'Ensign-Bickford Industries', 'locationCountry'],
  ['momentive', 'wd1', 'MC', 'Momentive'],
  ['bcbsla', 'wd1', 'Generation_Blue', 'Blue Cross and Blue Shield of Louisiana', 'us'],
  ['relx', 'wd3', 'RiskSolutions', 'LexisNexis Risk Solutions', 'Country___Territory'],
  ['covestro', 'wd3', 'cov_external', 'Covestro', 'Location_Country'],
  ['massgeneralbrigham', 'wd1', 'mgbexternal', 'Mass General Brigham', 'us'],
  ['cir', 'wd108', 'CIR_External_Career_Site', 'Cambridge Investment Research', 'us'],
  ['badgermeter', 'wd5', 'US_CareerSite', 'Badger Meter', 'us'],
  ['atcllc', 'wd5', 'atcllc', 'American Transmission Co.', 'us'],
  ['poet', 'wd1', 'POET', 'POET', 'us'],
  ['alliedsolutions', 'wd501', 'Allied_External', 'Allied Solutions', 'locationCountry'],
  ['lifefitness', 'wd1', 'searchLFN', 'Life Fitness', 'us'],
  ['cigna', 'wd5', 'cignacareers', 'The Cigna Group', 'Location_Country'],
  ['vrtx', 'wd501', 'vertex_careers', 'Vertex Pharmaceuticals', 'locationCountry'],
  ['hilbgroup', 'wd5', 'HG-Careers', 'Hilb Group', 'us'],
  ['caa', 'wd1', 'Careers', 'Creative Artists Agency', 'locationCountry'],
  ['mckesson', 'wd3', 'External_Careers', 'McKesson', 'Location_Country'],
  ['xcelenergy', 'wd1', 'External', 'Xcel Energy', 'us'],
  ['michelinhr', 'wd3', 'Michelin', 'Michelin', 'Location_Country'],
  ['commercebank', 'wd1', 'CommerceJobs', 'Commerce Bank', 'us'],
  ['pentair', 'wd5', 'pentair_careers', 'Pentair', 'Location_Country'],
  ['valmont', 'wd1', 'ValmontCareers', 'Valmont Industries', 'locationCountry'],
  ['utaustin', 'wd1', 'utstudent', 'The University of Texas at Austin', 'us'],
  ['koppers', 'wd5', 'Koppers', 'Koppers', 'us'],
  ['cboe', 'wd1', 'external_career_cboe', 'Cboe Global Markets', 'us'],
  ['applebank', 'wd5', 'applebankcareers', 'Apple Bank', 'us'],
  ['pacificlife', 'wd1', 'PacificLifeCareers', 'Pacific Life', 'locationCountry'],
  ['churchdwight', 'wd1', 'chdcareers', 'Church & Dwight', 'Country'],
  ['td', 'wd3', 'TD_Bank_Careers', 'TD Bank', 'locationCountry'],
  ['copart', 'wd12', 'copart', 'Copart'],
  ['allegion', 'wd5', 'careers', 'Allegion', 'Location_Country'],
  ['insperity', 'wd12', 'NSP', 'Insperity', 'us'],
  ['directsupply', 'wd501', 'direct-supply-careers', 'Direct Supply', 'us'],
  ['pwc', 'wd3', 'US_Entry_Level_Careers', 'PwC', 'us'],
  ['centene', 'wd5', 'Centene_External', 'Centene', 'locationCountry'],
  ['hysteryale', 'wd1', 'hyster-yalecareers', 'Hyster-Yale', 'us'],
  ['generalmotors', 'wd5', 'Careers_GM', 'General Motors', 'Location_Country'],
  ['humana', 'wd5', 'humana_external_career_site', 'Humana', 'us'],
  ['greenheckgroup', 'wd5', 'external', 'Greenheck Group', 'locationCountry'],
  ['mtb', 'wd5', 'Campus', 'M&T Bank', 'locationCountry'],
  ['swbc', 'wd1', 'swbccareers', 'SWBC'],
  ['greyco', 'wd108', 'GTI', 'Greystone', 'us'],
  ['veteransunited', 'wd1', 'VUHL', 'Veterans United Home Loans', 'us'],
  ['guardianlife', 'wd5', 'guardian-life-careers', 'Guardian Life', 'locationCountry'],
  ['haier', 'wd3', 'ge_appliances', 'GE Appliances', 'locationCountry'],
  ['umiami', 'wd1', 'UMCareerStaff', 'University of Miami', 'us'],
  ['generac', 'wd5', 'external', 'Generac'],
  ['mosaic', 'wd5', 'mosaic', 'The Mosaic Company', 'us'],
  ['zillow', 'wd5', 'Zillow_Group_External', 'Zillow'],
  ['nelnet', 'wd1', 'MyNelnet', 'Nelnet', 'us'],
  ['vanguard', 'wd5', 'vanguard_external', 'Vanguard'],
  ['iatinsurancegroup', 'wd1', 'iat', 'IAT Insurance Group', 'us'],
  ['guidestone', 'wd1', 'guidestone', 'GuideStone Financial Resources', 'us'],
  ['fanniemae', 'wd1', 'FannieMaeCareers', 'Fannie Mae', 'us'],
  ['gartner', 'wd5', 'EXT', 'Gartner', 'locationCountry'],
  // Hospitals, schools, universities, museums, arts and youth services found by
  // searching for Workday internship postings in those fields. Some list interns
  // only seasonally (for example the Met, the BSO and the NBA).
  ['teamwass', 'wd5', 'wassermancareers', 'Wasserman', 'locationCountry'],
  ['mymvw', 'wd5', 'MVW', 'Marriott Vacations Worldwide', 'locationCountry'],
  ['awe', 'wd1', 'Art_and_Wellness', 'Crystal Bridges Museum of American Art', 'locationCountry'],
  ['yai', 'wd5', 'Careers', 'YAI', 'locationCountry'],
  ['wisconsin', 'wd1', 'UW_Students', 'Universities of Wisconsin', 'us'],
  ['livenation', 'wd503', 'LNExternalSite', 'Live Nation', 'Location_Country'],
  ['nyp', 'wd1', 'nypcareers', 'NewYork-Presbyterian', 'us'],
  ['youthvillages', 'wd1', 'youthvillagescareers', 'Youth Villages', 'us'],
  ['avera', 'wd5', 'avera-careers', 'Avera Health', 'locationCountry'],
  ['montefiore', 'wd12', 'MMC_Volunteer', 'Montefiore Medical Center', 'us'],
  ['jjc', 'wd1', 'JJCHR', 'Joliet Junior College', 'locationCountry'],
  ['bilh', 'wd1', 'External', 'Beth Israel Lahey Health', 'us'],
  ['rfcuny', 'wd108', 'RFCUNY', 'Research Foundation of CUNY', 'us'],
  ['psu', 'wd1', 'PSU_Staff', 'Penn State University', 'us'],
  ['heihotels', 'wd12', 'External_Career_Site', 'HEI Hotels & Resorts', 'us'],
  [
    'foundationccc',
    'wd1',
    'fccc-careers',
    'Foundation for California Community Colleges',
    'locationCountry',
  ],
  ['rogersbh', 'wd1', 'RBHCareer', 'Rogers Behavioral Health', 'locationCountry'],
  ['sih', 'wd5', 'SIH_External', 'Southern Illinois Healthcare', 'locationCountry'],
  ['asd', 'wd5', 'ASD20', 'Academy District 20', 'us'],
  ['imh', 'wd108', 'IntermountainCareers', 'Intermountain Health', 'us'],
  ['chesterfield', 'wd5', 'CCPS1', 'Chesterfield County Public Schools', 'us'],
  ['memorialhealthcare', 'wd1', 'MHS_Careers', 'Memorial Healthcare System', 'us'],
  ['boeing', 'wd1', 'INTERN', 'Boeing', 'us'],
  ['woodruffcenter', 'wd5', 'woodruffcenter', 'Woodruff Arts Center', 'us'],
  ['baystatehealth', 'wd12', 'External_Careers', 'Baystate Health', 'us'],
  ['bso', 'wd1', 'BSO', 'Boston Symphony Orchestra', 'us'],
  ['metmuseum', 'wd5', 'metmuseumcareers', 'The Metropolitan Museum of Art', 'us'],
  ['seaworldentertainment', 'wd1', 'SEA', 'SeaWorld Parks & Entertainment', 'us'],
  ['uasys', 'wd5', 'uasys', 'University of Arkansas for Medical Sciences', 'us'],
  ['nba', 'wd108', 'nbacareers', 'NBA'],
  ['nb', 'wd1', 'NBCareers', 'Neuberger Berman'],
  ['huntingtonlibrary', 'wd1', 'HuntingtonCareers', 'The Huntington Library', 'us'],
  ['ngs', 'wd1', 'ngs_external_career_site_intern', 'National Geographic Society', 'us'],
  ['brighthorizons', 'wd5', 'External-NorthAmerica', 'Bright Horizons', 'locationCountry'],
  ['fordfoundation', 'wd1', 'FordFoundationCareerPage', 'Ford Foundation', 'us'],
  ['ymcaatlanta', 'wd1', 'YMCA-Careers', 'YMCA of Metro Atlanta', 'us'],
  ['american', 'wd1', 'AU', 'American University'],
  ['hcpss', 'wd1', 'hcpss', 'Howard County Public School System', 'us'],
  ['osu', 'wd1', 'OSUCareers', 'The Ohio State University', 'us'],
];
const nycStudents = new URL('https://data.cityofnewyork.us/resource/kpav-sd4t.json');
nycStudents.searchParams.set(
  '$select',
  'job_id,agency,posting_type,business_title,civil_service_title,career_level,work_location,job_category,job_description,minimum_qual_requirements,preferred_skills,posting_date,posting_updated,post_until',
);
nycStudents.searchParams.set(
  '$where',
  "posting_type = 'External' AND (upper(business_title) like '%INTERN%' OR upper(civil_service_title) like '%COLLEGE AIDE%')",
);
nycStudents.searchParams.set('$order', 'posting_updated DESC, job_id ASC');
nycStudents.searchParams.set('$limit', '100');
nycStudents.searchParams.set('$offset', '0');
export const DEFAULT_SOURCES = [
  {
    id: 'community:vansh-2027',
    type: 'community',
    label: 'Vansh / CSCareers 2027',
    url: 'https://raw.githubusercontent.com/vanshb03/Summer2027-Internships/dev/.github/scripts/listings.json',
  },
  { id: 'nyc:students', type: 'nyc', label: 'NYC Open Data student jobs', url: nycStudents.href },
  {
    id: 'himalayas:us-internships',
    type: 'himalayas',
    label: 'Himalayas US internships',
    refreshMs: 86400000,
    url: 'https://himalayas.app/jobs/api/search?country=US&exclude_worldwide=true&employment_type=Intern&page=1',
  },
  {
    id: 'himalayas:us-entry',
    type: 'himalayas',
    label: 'Himalayas US entry level',
    refreshMs: 86400000,
    url: 'https://himalayas.app/jobs/api/search?country=US&exclude_worldwide=true&seniority=Entry-level&page=1',
  },
  ...boards.map(([type, board, company]) => ({
    id: `${type}:${board}`,
    type,
    company,
    label: `${company} (${type})`,
    url:
      type === 'greenhouse'
        ? `https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`
        : type === 'lever'
          ? `https://api.lever.co/v0/postings/${board}?mode=json&limit=100&skip=0`
          : `https://api.ashbyhq.com/posting-api/job-board/${board}`,
  })),
  ...workdayBoards.map(([tenant, center, site, company, country]) => ({
    id: `workday:${tenant}`,
    type: 'workday',
    company,
    country,
    label: `${company} (Workday)`,
    url: `https://${tenant}.${center}.myworkdayjobs.com/wday/cxs/${tenant}/${site}/jobs`,
  })),
  ...smartBoards.map(([board, company]) => ({
    id: `smartrecruiters:${board}`,
    type: 'smartrecruiters',
    company,
    label: `${company} (SmartRecruiters)`,
    url: `https://api.smartrecruiters.com/v1/companies/${board}/postings?country=us&q=intern&destination=PUBLIC&limit=100&offset=0`,
  })),
  {
    id: 'jobicy:usa',
    type: 'jobicy',
    label: 'Jobicy USA',
    url: 'https://jobicy.com/api/jobs?count=100&geo=usa',
  },
  ...['summer-2027', 'spring-2027', 'winter-2027', 'fall-2026', 'unscheduled'].map((term) => ({
    id: `keryx:${term}`,
    type: 'keryx',
    label: `Keryx ${term}`,
    url: `https://raw.githubusercontent.com/GodlyDonuts/keryx/main/internships/${term}.md`,
  })),
  ...himalayasFields.flatMap((field) =>
    [
      ['internships', 'employment_type', 'Intern'],
      ['entry', 'seniority', 'Entry-level'],
    ].map(([kind, param, value]) => {
      const url = new URL(
        'https://himalayas.app/jobs/api/search?country=US&exclude_worldwide=true&page=1',
      );
      url.searchParams.set(param, value);
      url.searchParams.set('q', field);
      return {
        id: `himalayas:${field.replace(/ /g, '-')}-${kind}`,
        type: 'himalayas',
        label: `Himalayas US ${field} ${kind === 'entry' ? 'entry level' : kind}`,
        refreshMs: 86400000,
        url: url.href,
      };
    }),
  ),
];

export function plainText(value, max = 16000) {
  let text = typeof value === 'string' ? value.slice(0, 100000) : '';
  for (let i = 0; i < 2; i++)
    text = text
      .replace(
        /&(?:lt|gt|amp|quot|apos|nbsp);/gi,
        (entity) =>
          ({ '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ' })[
            entity.toLowerCase()
          ],
      )
      .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code) => {
        const number = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code);
        return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : ' ';
      });
  return text
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}
function link(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}
function date(value) {
  const timestamp = typeof value === 'number' && value < 1e12 ? value * 1000 : value;
  const parsed = new Date(timestamp || '');
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : '';
}

export function normalizeJobs(source, payload, now = Date.now()) {
  const rows = ['lever', 'community', 'nyc', 'keryx'].includes(source.type)
    ? payload
    : source.type === 'arbeitnow'
      ? payload?.data
      : source.type === 'smartrecruiters'
        ? payload?.content
        : payload?.jobs;
  if (!Array.isArray(rows) || payload?.success === false)
    throw new Error('Unexpected source response format.');
  return rows
    .map((item) => providerFields(source, item, now))
    .filter(
      (item) =>
        item && typeof item === 'object' && item.isListed !== false && item.active !== false,
    )
    .map((item) => {
      const type = source.type;
      const title = plainText(item.title || item.text || item.jobTitle, 240);
      const company = plainText(item.company_name || item.companyName || source.company, 160);
      const location = plainText(
        type === 'greenhouse'
          ? item.location?.name
          : type === 'lever'
            ? item.categories?.location
            : type === 'jobicy'
              ? item.jobGeo
              : [item.location, ...(item.secondaryLocations || []).map((place) => place.location)]
                  .filter(Boolean)
                  .join('; '),
        800,
      );
      const url = link(item.absolute_url || item.hostedUrl || item.jobUrl || item.url);
      const description = plainText(
        [
          item.content || item.descriptionPlain || item.description || item.jobDescription,
          item.descriptionBodyPlain,
          ...(Array.isArray(item.lists) ? item.lists.map((list) => list.content) : []),
          item.additionalPlain,
        ]
          .filter(Boolean)
          .join(' '),
      );
      const tags = [
        ...(Array.isArray(item.tags) ? item.tags : []),
        ...(Array.isArray(item.jobIndustry) ? item.jobIndustry : []),
        ...(Array.isArray(item.departments) ? item.departments.map((dept) => dept?.name) : []),
        ...(type === 'lever' ? [item.categories?.department, item.categories?.team] : []),
        ...(type === 'ashby' ? [item.department, item.team] : []),
      ]
        .filter((tag) => typeof tag === 'string')
        .slice(0, 12)
        .map((tag) => plainText(tag, 70));
      const employmentType = plainText(
        item.employmentType ||
          item.categories?.commitment ||
          item.job_types?.join(' ') ||
          item.jobType?.join(' ') ||
          '',
        100,
      );
      return {
        id: `${source.id}:${item.id || item.slug || url}`,
        title,
        company,
        ...normalizeLocation({
          location,
          title,
          countries: [
            item.country,
            ...(Array.isArray(item.countries) ? item.countries : []),
            item.address?.postalAddress?.addressCountry,
            ...(item.secondaryLocations || []).map(
              (place) => place.address?.postalAddress?.addressCountry,
            ),
          ],
          workplace: plainText(item.workplaceType || item.workplace, 80),
          remote: type === 'jobicy' || item.remote === true || item.isRemote === true,
        }),
        url,
        sourceUrl: link(item.sourceUrl),
        expiresAt: date(item.expiresAt),
        description,
        detailsLimited: item.detailsLimited === true,
        tags,
        employmentType,
        experienceLevel: plainText(item.jobLevel || '', 80),
        publishedAt: date(
          item.first_published ||
            item.publishedAt ||
            item.pubDate ||
            item.createdAt ||
            item.created_at,
        ),
        deadline: date(item.application_deadline)?.slice(0, 10) || '',
        source: source.label,
        sourceId: source.id,
      };
    })
    .filter(
      (item) =>
        item.title && item.company && item.url && (source.type !== 'himalayas' || item.expiresAt),
    );
}

// Only call with a registry URL or an ID-derived URL on that same fixed origin.
async function readText(url, fetchImpl, signal, body) {
  const response = await fetchImpl(url.href, {
    signal,
    redirect: 'error',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'SyllabusJobDiscovery/1.0',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Object.assign(new Error(`Source returned HTTP ${response.status}.`), {
      status: response.status,
    });
  }
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 16 * 1024 * 1024) {
        await reader.cancel();
        throw new Error('Source response exceeded size limit.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function readJson(url, fetchImpl, signal, body) {
  return JSON.parse(await readText(url, fetchImpl, signal, body));
}

// Only explicit country text or a city/state/ZIP form is certain; two-letter
// prefixes such as "DE - Monheim" can be countries, so those read details.
const workdayUS = new RegExp(
  `\\b(?:USA|United States)\\b|^US\\b|\\b[A-Z][a-z]+,? [A-Z]{2},? \\d{5}\\b|[a-z][ -]+(?:${stateCodes})$`,
);
// Workday uses one id for the United States across employers.
const WORKDAY_US = 'bc33aa3152ec42d4995f4791a106ed09';
function workdayPosted(value, now) {
  const text = String(value || '');
  const days = /today/i.test(text)
    ? 0
    : /yesterday/i.test(text)
      ? 1
      : Number(/(\d+) days? ago/i.exec(text)?.[1]);
  // "30+ Days Ago" is not an exact date, so it stays unknown.
  return Number.isFinite(days) && !/\+/.test(text)
    ? new Date(now - days * 86400000).toISOString()
    : '';
}

// Workday search rows carry title, place and path only. Rows whose country is
// unclear (for example "3 Locations") read the public detail JSON, a few per site.
async function fetchWorkday(source, fetchImpl, signal) {
  const listing = new URL(source.url);
  const base = `${listing.origin}${listing.pathname.replace(/\/jobs$/, '')}`;
  const site = listing.pathname.split('/')[4];
  const rows = [];
  let total = 0;
  let truncated = false;
  for (let page = 0; page < 3; page++) {
    const data = await readJson(listing, fetchImpl, signal, {
      limit: 20,
      offset: page * 20,
      searchText: 'intern',
      appliedFacets:
        source.country && source.country !== 'us' ? { [source.country]: [WORKDAY_US] } : {},
    });
    if (!Array.isArray(data.jobPostings)) throw new Error('Unexpected source response format.');
    // Workday reports the total on the first page only.
    if (!page) total = Number(data.total) || 0;
    for (const row of data.jobPostings)
      if (
        typeof row?.title === 'string' &&
        typeof row.externalPath === 'string' &&
        /^\/job\/[\w.~%!&'()*+,;=:@/-]{1,300}$/.test(row.externalPath) &&
        isInternship(row.title)
      )
        rows.push(row);
    const more = total > (page + 1) * 20 && data.jobPostings.length === 20;
    if (!more) break;
    if (page === 2) {
      truncated = true;
      break;
    }
  }
  const now = Date.now();
  const certainUS = (text) =>
    Boolean(source.country) || workdayUS.test(text) || hasUSStateSuffix(text);
  const unclear = rows.filter(
    ({ locationsText: text = '' }) => !certainUS(text) && !namesForeignCountry(text),
  );
  const details = new Map();
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(4, unclear.length) }, async () => {
      while (next < Math.min(unclear.length, 10) && !signal.aborted) {
        const row = unclear[next++];
        try {
          details.set(
            row,
            (await readJson(new URL(`${base}${row.externalPath}`), fetchImpl, signal))
              .jobPostingInfo || {},
          );
        } catch {
          truncated = true;
        }
      }
    }),
  );
  if (unclear.length > 10) truncated = true;
  const jobs = rows.map((row) => {
    const detail = details.get(row);
    const location =
      (!/^unknown$/i.test(detail?.location || '') && detail?.location) || row.locationsText || '';
    const country =
      detail?.country?.descriptor ||
      (certainUS(row.locationsText || '')
        ? 'United States'
        : namesForeignCountry(row.locationsText || '')
          ? 'Other'
          : 'Unknown'); // never assumed to be US
    return {
      id: row.bulletFields?.[0] || row.externalPath,
      title: row.title,
      location,
      countries: [/^united states/i.test(country) ? 'US' : country],
      url: `${listing.origin}/${site}${row.externalPath}`,
      description: detail?.jobDescription || '',
      detailsLimited: !detail?.jobDescription,
      employmentType: 'Internship',
      publishedAt: workdayPosted(row.postedOn, now),
    };
  });
  return { jobs: normalizeJobs(source, { jobs }), truncated };
}

async function fetchSmartRecruiters(source, fetchImpl, signal) {
  const candidates = new Set();
  let truncated = false;
  for (let page = 0; page < 3; page++) {
    const url = new URL(source.url);
    url.searchParams.set('offset', String(page * 100));
    const data = await readJson(url, fetchImpl, signal);
    if (!Array.isArray(data.content)) throw new Error('Unexpected source response format.');
    for (const item of data.content) {
      if (
        item &&
        /^[A-Za-z0-9-]{1,80}$/.test(String(item.id ?? '')) &&
        isInternship(
          item.name || '',
          `${item.typeOfEmployment?.label || ''} ${item.experienceLevel?.label || ''}`,
        ) &&
        (!item.visibility || item.visibility === 'PUBLIC')
      )
        candidates.add(String(item.id));
    }
    const more = Number(data.totalFound) > page * 100 + data.content.length;
    if (candidates.size >= 20 || !more || !data.content.length || page === 2) {
      truncated = more || candidates.size > 20;
      break;
    }
  }
  const ids = [...candidates].slice(0, 20);
  const details = [];
  let failures = 0;
  let next = 0;
  // Four detail reads per employer finish within the source timeout; the shared
  // limiter still caps total upstream requests. Results keep listing order.
  await Promise.all(
    Array.from({ length: Math.min(4, ids.length) }, async () => {
      while (next < ids.length && !signal.aborted) {
        const index = next++;
        const url = new URL(source.url);
        url.search = '';
        url.pathname = `${url.pathname.replace(/\/$/, '')}/${encodeURIComponent(ids[index])}`;
        try {
          details[index] = normalizeJobs(source, {
            content: [await readJson(url, fetchImpl, signal)],
          });
        } catch {
          failures++;
          truncated = true;
        }
      }
    }),
  );
  if (next < ids.length) truncated = true;
  const jobs = details.filter(Boolean).flat();
  if (failures && !jobs.length) throw new Error('Posting details unavailable.');
  return { jobs, truncated };
}

// Keyless Himalayas callers share one allowance and parallel bursts return HTTP 429,
// so its feeds load one request at a time and back off only when rate limited.
let himalayasLane = Promise.resolve();
export function fetchSource(source, fetchImpl = fetch) {
  if (source.type !== 'himalayas') return readSource(source, fetchImpl);
  const run = himalayasLane.then(() => readSource(source, fetchImpl));
  himalayasLane = run.catch(() => {});
  return run;
}
const HIMALAYAS_RETRY_MS = [2000, 4000];
async function readHimalayas(url, fetchImpl, signal) {
  for (const wait of [...HIMALAYAS_RETRY_MS, null]) {
    try {
      return await readJson(url, fetchImpl, signal);
    } catch (error) {
      if (error.status !== 429 || wait === null) throw error;
      await delay(wait, undefined, { signal });
    }
  }
}

// Cap time, bytes and pages. Never follow a response-provided URL or redirect.
async function readSource(source, fetchImpl) {
  const signal = AbortSignal.timeout(12000);
  if (source.type === 'smartrecruiters') return fetchSmartRecruiters(source, fetchImpl, signal);
  if (source.type === 'workday') return fetchWorkday(source, fetchImpl, signal);
  if (source.type === 'keryx')
    return {
      jobs: normalizeJobs(
        source,
        parseKeryx(await readText(new URL(source.url), fetchImpl, signal)),
      ),
      truncated: false,
    };
  const jobs = [];
  let url = new URL(source.url);
  let truncated = false;
  for (let page = 0; page < 3; page++) {
    let data;
    try {
      data =
        source.type === 'himalayas'
          ? await readHimalayas(url, fetchImpl, signal)
          : await readJson(url, fetchImpl, signal);
    } catch (error) {
      // Keep pages already read when a later page is slow or fails.
      if (!page) throw error;
      truncated = true;
      break;
    }
    jobs.push(...normalizeJobs(source, data));
    const more =
      source.type === 'nyc'
        ? data.length === 100
        : source.type === 'lever'
          ? data.length === 100
          : source.type === 'arbeitnow'
            ? Boolean(data.links?.next)
            : source.type === 'himalayas'
              ? data.jobs.length === 20
              : source.type === 'jobicy'
                ? typeof data.nextCursor === 'string' && data.nextCursor.length > 0
                : false;
    if (!more) break;
    if (page === 2) {
      truncated = true;
      break;
    }
    url = new URL(source.url);
    if (source.type === 'lever') url.searchParams.set('skip', String((page + 1) * 100));
    if (source.type === 'nyc') url.searchParams.set('$offset', String((page + 1) * 100));
    if (source.type === 'arbeitnow' || source.type === 'himalayas')
      url.searchParams.set('page', String(page + 2));
    if (source.type === 'jobicy') {
      if (data.nextCursor.length > 2000) throw new Error('Invalid source cursor.');
      url.searchParams.set('cursor', data.nextCursor);
    }
  }
  return { jobs, truncated };
}
