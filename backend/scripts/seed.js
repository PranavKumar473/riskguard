/**
 * scripts/seed.js — Rich synthetic data seeder
 * Covers all 6 vendor categories + realistic edge cases
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Vendor = require('../models/Vendor');
const Exception = require('../models/Exception');
const {
  calculateVendorRuleScore,
  combineVendorAndExceptions,
  getRiskLevel,
  getSecurityGrade
} = require('../utils/riskEngine');

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

const VENDOR_DATA = [
  // ── CLOUD PROVIDERS ────────────────────────────────────────────────────────
  {
    name: 'AWS Enterprise Services',
    vendorCategory: 'Cloud Provider',
    dataAccess: 'Financial',
    dataAccessScope: 'Full S3 bucket access, EC2 management, IAM root access',
    contractEnd: daysFromNow(180),
    breachStatus: false,
    financialHealthScore: 98,
    complianceFrameworks: ['SOC2', 'ISO27001', 'NIST'],
    certifications: [{ name: 'ISO27001', expiryDate: daysFromNow(300), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'NimbusTech Cloud Solutions',
    vendorCategory: 'Cloud Provider',
    dataAccess: 'PII',
    dataAccessScope: 'Customer database read/write, backup storage',
    contractEnd: daysFromNow(-15), // EXPIRED — contract ended
    breachStatus: false,
    financialHealthScore: 62,
    complianceFrameworks: ['GDPR', 'SOC2'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(-5), isVerified: false }], // EXPIRED CERT
    thirdPartyIncidents: 1,
    conflictingCertInfo: true, // claims SOC2 is active — LYING
    accessRevoked: false // CONTRACT EXPIRED BUT ACCESS NOT REVOKED
  },
  {
    name: 'Azure Global Infrastructure',
    vendorCategory: 'Cloud Provider',
    dataAccess: 'Internal',
    dataAccessScope: 'Dev/Test environment only, no production data',
    contractEnd: daysFromNow(365),
    breachStatus: false,
    financialHealthScore: 97,
    complianceFrameworks: ['ISO27001', 'NIST', 'SOC2'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(400), isVerified: true }, { name: 'ISO27001', expiryDate: daysFromNow(250), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },

  // ── CONTRACTORS & CONSULTANTS ──────────────────────────────────────────────
  {
    name: 'RedTeam Security Consultants',
    vendorCategory: 'Contractor/Consultant',
    dataAccess: 'PII',
    dataAccessScope: 'Penetration testing access — full network + production db',
    contractEnd: daysFromNow(5), // EXPIRING VERY SOON
    breachStatus: false,
    financialHealthScore: 55,
    complianceFrameworks: ['NIST', 'SOC2'],
    certifications: [{ name: 'CREST', expiryDate: daysFromNow(90), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'DataBridge Consulting Group',
    vendorCategory: 'Contractor/Consultant',
    dataAccess: 'Financial',
    dataAccessScope: 'they access the main database',  // VAGUE SCOPE — edge case
    contractEnd: daysFromNow(-60), // EXPIRED
    breachStatus: true,
    lastBreachDate: daysFromNow(-45), // RECENT BREACH
    breachAcknowledged: false, // BREACH NOT ACKNOWLEDGED
    financialHealthScore: 28, // FINANCIAL DISTRESS
    complianceFrameworks: ['GDPR', 'PCI-DSS'],
    certifications: [],  // NO CERTS — compliance gap
    thirdPartyIncidents: 2,
    conflictingCertInfo: false,
    accessRevoked: false // EXPIRED CONTRACT, NOT REVOKED
  },
  {
    name: 'GlobalSys IT Contractors',
    vendorCategory: 'Contractor/Consultant',
    dataAccess: 'Internal',
    dataAccessScope: 'Helpdesk ticketing system, no sensitive data',
    contractEnd: daysFromNow(120),
    breachStatus: false,
    financialHealthScore: 70,
    complianceFrameworks: ['ISO27001'],
    certifications: [{ name: 'ISO27001', expiryDate: daysFromNow(150), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },

  // ── SOFTWARE VENDORS (AV, backup, security) ────────────────────────────────
  {
    name: 'ShieldAV Enterprise',
    vendorCategory: 'Software Vendor',
    dataAccess: 'Internal',
    dataAccessScope: 'Endpoint agent on all workstations, network traffic monitoring',
    contractEnd: daysFromNow(200),
    breachStatus: true,
    lastBreachDate: daysFromNow(-200), // 200 days ago — old breach
    breachAcknowledged: true, // they're fixing it
    financialHealthScore: 72,
    complianceFrameworks: ['NIST', 'ISO27001'],
    certifications: [{ name: 'ISO27001', expiryDate: daysFromNow(6), isVerified: true }], // EXPIRING IN 6 DAYS
    thirdPartyIncidents: 1,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'VaultBackup Solutions',
    vendorCategory: 'Software Vendor',
    dataAccess: 'Financial',
    dataAccessScope: 'Full backup of financial records, encryption keys stored externally',
    contractEnd: daysFromNow(90),
    breachStatus: false,
    financialHealthScore: 45,
    complianceFrameworks: ['SOC2', 'ISO27001', 'PCI-DSS'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(-20), isVerified: true }], // EXPIRED
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'CyberFortress SIEM',
    vendorCategory: 'Software Vendor',
    dataAccess: 'Internal',
    dataAccessScope: 'SIEM log ingestion — all server and network logs',
    contractEnd: daysFromNow(300),
    breachStatus: false,
    financialHealthScore: 80,
    complianceFrameworks: ['NIST', 'SOC2'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(200), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },

  // ── INTEGRATION PARTNERS ───────────────────────────────────────────────────
  {
    name: 'ConnectAPI Systems',
    vendorCategory: 'Integration Partner',
    dataAccess: 'PII',
    dataAccessScope: 'REST API integration — customer profile data, order history',
    contractEnd: daysFromNow(60),
    breachStatus: false,
    financialHealthScore: 58,
    complianceFrameworks: ['GDPR', 'CCPA'],
    certifications: [{ name: 'ISO27001', expiryDate: daysFromNow(-30), isVerified: false }], // expired, vendor claiming valid
    thirdPartyIncidents: 1,
    conflictingCertInfo: true, // CONFLICT
    accessRevoked: false
  },
  {
    name: 'DataSync Bridge',
    vendorCategory: 'Integration Partner',
    dataAccess: 'Financial',
    dataAccessScope: 'ERP integration — billing, invoices, AP/AR data',
    contractEnd: daysFromNow(250),
    breachStatus: false,
    financialHealthScore: 75,
    complianceFrameworks: ['SOC2', 'PCI-DSS'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(180), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'Nexus Webhook Platform',
    vendorCategory: 'Integration Partner',
    dataAccess: 'Internal',
    dataAccessScope: '',  // COMPLETELY UNDOCUMENTED SCOPE
    contractEnd: daysFromNow(-90),
    breachStatus: false,
    financialHealthScore: 18, // CRITICAL FINANCIAL DISTRESS
    complianceFrameworks: [],
    certifications: [],
    thirdPartyIncidents: 3, // HIGH supply chain risk
    conflictingCertInfo: false,
    accessRevoked: false // CONTRACT LONG EXPIRED, ACCESS NOT REVOKED
  },

  // ── MANAGED SERVICE PROVIDERS ──────────────────────────────────────────────
  {
    name: 'Apex Managed IT Services',
    vendorCategory: 'Managed Service Provider',
    dataAccess: 'PII',
    dataAccessScope: 'Full managed desktop, email, identity management — admin on all workstations',
    contractEnd: daysFromNow(400),
    breachStatus: true,
    lastBreachDate: daysFromNow(-15), // VERY RECENT BREACH
    breachAcknowledged: false, // NOT ACKNOWLEDGED — RED FLAG
    financialHealthScore: 60,
    complianceFrameworks: ['SOC2', 'HIPAA', 'NIST'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(100), isVerified: true }],
    thirdPartyIncidents: 2,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'NetGuard MSP',
    vendorCategory: 'Managed Service Provider',
    dataAccess: 'Internal',
    dataAccessScope: 'Network management, firewall config, VPN access',
    contractEnd: daysFromNow(180),
    breachStatus: false,
    financialHealthScore: 82,
    complianceFrameworks: ['ISO27001', 'NIST'],
    certifications: [{ name: 'ISO27001', expiryDate: daysFromNow(220), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'CloudOps 360 MSP',
    vendorCategory: 'Managed Service Provider',
    dataAccess: 'Financial',
    dataAccessScope: 'Infrastructure management — cloud cost optimization, database admin',
    contractEnd: daysFromNow(-30), // EXPIRED
    breachStatus: false,
    financialHealthScore: 35, // FINANCIAL CONCERN
    complianceFrameworks: ['SOC2'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(-10), isVerified: true }], // EXPIRED
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: true // ACCESS WAS PROPERLY REVOKED
  },

  // ── PAYMENT PROCESSORS ─────────────────────────────────────────────────────
  {
    name: 'PaySecure Global',
    vendorCategory: 'Payment Processor',
    dataAccess: 'Financial',
    dataAccessScope: 'Full payment processing — card data, bank transfers, recurring billing',
    contractEnd: daysFromNow(365),
    breachStatus: false,
    financialHealthScore: 88,
    complianceFrameworks: ['PCI-DSS', 'SOC2', 'GDPR'],
    certifications: [{ name: 'PCI-DSS Level 1', expiryDate: daysFromNow(180), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'FastPay Transactions Ltd',
    vendorCategory: 'Payment Processor',
    dataAccess: 'Financial',
    dataAccessScope: 'Card-not-present transactions, tokenization service',
    contractEnd: daysFromNow(25), // EXPIRING SOON
    breachStatus: true,
    lastBreachDate: daysFromNow(-380), // Old breach ~1yr ago
    breachAcknowledged: true,
    financialHealthScore: 50,
    complianceFrameworks: ['PCI-DSS', 'GDPR'],
    certifications: [{ name: 'PCI-DSS', expiryDate: daysFromNow(-3), isVerified: false }], // JUST EXPIRED
    thirdPartyIncidents: 1,
    conflictingCertInfo: true, // Claiming PCI-DSS valid — it's NOT
    accessRevoked: false
  },
  {
    name: 'MicroPay API Services',
    vendorCategory: 'Payment Processor',
    dataAccess: 'Financial',
    dataAccessScope: 'Micropayment processing, wallet integration',
    contractEnd: daysFromNow(500),
    breachStatus: false,
    financialHealthScore: 65,
    complianceFrameworks: ['PCI-DSS'],
    certifications: [{ name: 'PCI-DSS', expiryDate: daysFromNow(300), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },

  // ── HR PLATFORMS ───────────────────────────────────────────────────────────
  {
    name: 'PeopleFirst HRMS',
    vendorCategory: 'HR Platform',
    dataAccess: 'PII',
    dataAccessScope: 'Employee records, payroll, performance reviews, medical leave data',
    contractEnd: daysFromNow(270),
    breachStatus: false,
    financialHealthScore: 76,
    complianceFrameworks: ['GDPR', 'CCPA', 'HIPAA'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(150), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  },
  {
    name: 'TalentHub Platform',
    vendorCategory: 'HR Platform',
    dataAccess: 'PII',
    dataAccessScope: 'Recruitment data — candidate SSNs, background checks, salary info',
    contractEnd: daysFromNow(-45), // EXPIRED
    breachStatus: true,
    lastBreachDate: daysFromNow(-50), // VERY RECENT
    breachAcknowledged: false,
    financialHealthScore: 40,
    complianceFrameworks: ['GDPR', 'CCPA'],
    certifications: [], // NO CERTS + PII ACCESS = HIGH RISK
    thirdPartyIncidents: 1,
    conflictingCertInfo: false,
    accessRevoked: false // CRITICAL: HR platform with PII access, contract expired, not revoked
  },
  {
    name: 'PayrollPro Cloud',
    vendorCategory: 'HR Platform',
    dataAccess: 'Financial',
    dataAccessScope: 'Payroll processing, direct deposit, tax forms (W2, 1099)',
    contractEnd: daysFromNow(200),
    breachStatus: false,
    financialHealthScore: 83,
    complianceFrameworks: ['SOC2', 'GDPR'],
    certifications: [{ name: 'SOC2', expiryDate: daysFromNow(300), isVerified: true }],
    thirdPartyIncidents: 0,
    conflictingCertInfo: false,
    accessRevoked: false
  }
];

const EXCEPTIONS_DATA = [
  { typeKey: 'Admin', reason: 'Emergency admin access required during datacenter migration phase', expiryDays: -20 }, // EXPIRED
  { typeKey: 'Firewall', reason: 'Temporary firewall bypass for legacy ERP integration with ConnectAPI partner', expiryDays: 30 },
  { typeKey: 'Admin', reason: 'ok', expiryDays: 10 }, // SHORT REASON — edge case
  { typeKey: 'Data', reason: 'Extended data retention for ongoing regulatory audit — finance team approved', expiryDays: -5 }, // EXPIRED
  { typeKey: 'Firewall', reason: 'VPN tunnel exception for MSP remote monitoring tools', expiryDays: 60 },
  { typeKey: 'Admin', reason: 'Consultant needs full admin to complete security assessment before contract end', expiryDays: 3 },
  { typeKey: 'Data', reason: 'Payment processor needs extended log access for fraud investigation', expiryDays: -30 }, // EXPIRED
  { typeKey: 'Firewall', reason: 'Integration test environment firewall relaxed for 60-day UAT period', expiryDays: 45 },
];

async function run() {
  await connectDB();

  console.log('Clearing existing collections...');
  await Vendor.deleteMany({});
  await Exception.deleteMany({});

  console.log(`Inserting ${VENDOR_DATA.length} vendors with rich categorized data...`);
  const vendorDocs = await Vendor.insertMany(VENDOR_DATA);

  // Assign exceptions to specific vendors
  const exceptionTargets = [
    vendorDocs.find(v => v.name.includes('Apex')),          // MSP with recent breach
    vendorDocs.find(v => v.name.includes('DataBridge')),    // Consultant in distress
    vendorDocs.find(v => v.name.includes('GlobalSys')),     // Regular contractor
    vendorDocs.find(v => v.name.includes('ConnectAPI')),    // Integration partner
    vendorDocs.find(v => v.name.includes('NetGuard')),      // MSP
    vendorDocs.find(v => v.name.includes('RedTeam')),       // Security consultant
    vendorDocs.find(v => v.name.includes('FastPay')),       // Payment processor with breach
    vendorDocs.find(v => v.name.includes('VaultBackup')),   // Software vendor
  ].filter(Boolean);

  const exceptionDocs = EXCEPTIONS_DATA.map((ex, i) => ({
    type: ex.typeKey,
    reason: ex.reason,
    expiryDate: daysFromNow(ex.expiryDays),
    linkedVendor: exceptionTargets[i % exceptionTargets.length]._id
  }));

  console.log(`Inserting ${exceptionDocs.length} exceptions...`);
  await Exception.insertMany(exceptionDocs);

  console.log('Recalculating risk scores...');
  for (const vendor of vendorDocs) {
    const exceptions = exceptionDocs.filter(
      e => String(e.linkedVendor) === String(vendor._id)
    );
    const baseScore = calculateVendorRuleScore(vendor);
    const combined = combineVendorAndExceptions(baseScore, exceptions);
    vendor.ruleScore = combined;
    vendor.riskScore = combined;
    vendor.riskLevel = getRiskLevel(combined);
    vendor.securityGrade = getSecurityGrade(combined);
    await vendor.save();
  }

  console.log('✅ Seeding complete with rich categorized data!');
  await mongoose.connection.close();
  process.exit(0);
}

run().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
