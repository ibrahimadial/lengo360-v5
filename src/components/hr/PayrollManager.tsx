import { useState, useEffect } from 'react';
import { Building2, CalendarCheck, CheckCircle, Coins, DollarSign, Download, Edit2, Eye, FileText, MoreVertical, Plus, RefreshCw, Send, Trash2, User, ListPlus, X, Info } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { loadImageAsBase64 } from '../../utils/imageToBase64';
import QRCode from 'qrcode';
import PayrollItemsManager from './PayrollItemsManager';

interface PayrollItem {
  id?: string;
  allowance_type_id?: string;
  code: string;
  name: string;
  category: 'allowance' | 'bonus' | 'overtime' | 'deduction';
  quantity: number;
  rate: number;
  amount: number;
}

interface RTSTaxBracket {
  id: string;
  bracket_name: string;
  min_amount: number;
  max_amount: number | null;
  rate: number;
  order_index: number;
  taxable_amount?: number;
  tax_amount?: number;
}

export default function PayrollManager() {
  const { currency } = useCompanyCurrency();
  const [employees, setEmployees] = useState<any[]>([]);
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPayroll, setEditingPayroll] = useState<any>(null);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusPayroll, setStatusPayroll] = useState<any>(null);
  const [allowanceTypes, setAllowanceTypes] = useState<any[]>([]);
  const [payrollItems, setPayrollItems] = useState<PayrollItem[]>([]);
  const [showItemsModal, setShowItemsModal] = useState(false);
  const [rtsBrackets, setRtsBrackets] = useState<RTSTaxBracket[]>([]);
  const [rtsDetails, setRtsDetails] = useState<RTSTaxBracket[]>([]);
  const { user } = useAuth();

  // Fonction pour formater les postes (enlever les underscores)
  const formatPosition = (position: string) => {
    if (!position) return '';
    return position.replace(/_/g, ' ');
  };

  const formatEmploymentType = (type: string) => {
    if (!type) return 'CDI';

    // Map des valeurs possibles vers leurs équivalents français
    const typeMap: { [key: string]: string } = {
      'full_time': 'CDI',
      'part_time': 'Temps partiel',
      'contract': 'CDD',
      'internship': 'Stage',
      'CDI': 'CDI',
      'CDD': 'CDD',
      'Stage': 'Stage',
      'Freelance': 'Freelance',
      'Temps partiel': 'Temps partiel'
    };

    return typeMap[type] || type;
  };

  const formatAmount = (amount: number): string => {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [formData, setFormData] = useState({
    employee_id: '',
    period_month: currentMonth,
    period_year: currentYear,

    // Company info
    company_name: '',
    company_address: '',
    company_rccm: '',
    company_cnss: '',
    company_logo_url: '',

    // Employee info
    employee_number: '',
    employee_name: '',
    employee_phone: '',
    position: '',
    employment_type: 'CDI',
    hire_date: '',
    seniority_years: 0,
    seniority_months: 0,
    base_hours: 173.33,

    // Remuneration
    gross_salary: 0,
    bonuses: 0,
    overtime_pay: 0,

    // Deductions
    cnss_employee: 0,
    irpp: 0,
    rts_5_percent: 0,
    rts_8_percent: 0,
    rts_10_percent: 0,
    rts_15_percent: 0,
    rts_20_percent: 0,
    other_deductions: 0,
    other_deductions_label: '',

    // Net salary (calculated)
    net_salary: 0,

    // Employer charges (calculated)
    cnss_employer: 0,
    versement_forfaitaire: 0, // 6%
    onfpp: 0, // 1.5%
    total_employer_cost: 0,

    // Leave information
    leave_entitlement: 0,
    leave_taken: 0,
    leave_balance: 0,
    unpaid_leave_days: 0,
    unpaid_leave_deduction: 0,

    payment_method: 'bank_transfer',
    observations: ''
  });

  const months = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ];

  // Function to load and add logo to PDF
  const addLogoToPDF = async (doc: any, logoUrl: string) => {
    // Draw white background rectangle with border
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.setFillColor(255, 255, 255);
    doc.rect(175, 5, 30, 15, 'FD');

    if (!logoUrl) {
      // If no logo, show placeholder
      doc.setTextColor(200, 200, 200);
      doc.setFontSize(7);
      doc.text('LOGO', 190, 13, { align: 'center' });
      return;
    }

    try {
      let base64: string | null = null;

      // Check if URL is from Supabase storage
      if (logoUrl.includes('supabase')) {
        // Extract bucket and path from URL
        const urlParts = logoUrl.split('/storage/v1/object/public/');
        if (urlParts.length === 2) {
          const [bucket, ...pathParts] = urlParts[1].split('/');
          const path = pathParts.join('/');
          base64 = await loadImageAsBase64(supabase.storage, bucket, path);
        }
      }

      // If not Supabase or failed, try to load directly
      if (!base64) {
        const response = await fetch(logoUrl);
        const blob = await response.blob();

        // Convert blob to base64 using Promise
        base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') {
              resolve(reader.result);
            } else {
              reject(new Error('Failed to convert image to base64'));
            }
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }

      if (base64) {
        // Get image dimensions
        const imgDimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            resolve({ width: img.width, height: img.height });
          };
          img.onerror = reject;
          img.src = base64!;
        });

        // Calculate dimensions to fit in the box while maintaining aspect ratio
        const boxWidth = 28; // Leave 1mm margin on each side
        const boxHeight = 13; // Leave 1mm margin on each side
        const imgRatio = imgDimensions.width / imgDimensions.height;
        const boxRatio = boxWidth / boxHeight;

        let finalWidth: number;
        let finalHeight: number;

        if (imgRatio > boxRatio) {
          // Image is wider, fit to width
          finalWidth = boxWidth;
          finalHeight = boxWidth / imgRatio;
        } else {
          // Image is taller, fit to height
          finalHeight = boxHeight;
          finalWidth = boxHeight * imgRatio;
        }

        // Center the logo in the box
        const xPos = 175 + (30 - finalWidth) / 2;
        const yPos = 5 + (15 - finalHeight) / 2;

        // Detect image format from base64
        const imageFormat = base64.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
        doc.addImage(base64, imageFormat, xPos, yPos, finalWidth, finalHeight);
      }
    } catch (error) {
            // Show placeholder if error
      doc.setTextColor(200, 200, 200);
      doc.setFontSize(7);
      doc.text('LOGO', 190, 13, { align: 'center' });
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  useEffect(() => {
    calculatePayroll();
  }, [
    formData.gross_salary,
    formData.bonuses,
    formData.overtime_pay,
    formData.irpp_rate,
    formData.other_deductions
  ]);

  // Synchroniser les totaux des items avec formData
  useEffect(() => {
    const totalAllowances = payrollItems
      .filter(i => i.category === 'allowance')
      .reduce((sum, i) => sum + i.amount, 0);
    const totalBonuses = payrollItems
      .filter(i => i.category === 'bonus')
      .reduce((sum, i) => sum + i.amount, 0);
    const totalOvertime = payrollItems
      .filter(i => i.category === 'overtime')
      .reduce((sum, i) => sum + i.amount, 0);

    setFormData(prev => ({
      ...prev,
      bonuses: totalAllowances + totalBonuses,
      overtime_pay: totalOvertime
    }));
  }, [payrollItems]);

  // S'assurer que les champs de l'entreprise sont toujours à jour
  useEffect(() => {
    if (companyInfo && !editingPayroll && showForm) {
      setFormData(prev => ({
        ...prev,
        company_name: companyInfo.name || '',
        company_address: companyInfo.address || '',
        company_rccm: companyInfo.registration_number || companyInfo.rccm || '',
        company_cnss: companyInfo.company_cnss_number || '',
        company_logo_url: companyInfo.logo_url || ''
      }));
      setLogoPreview(companyInfo.logo_url || '');
    }
  }, [companyInfo, showForm, editingPayroll]);

  const calculateRTSByBrackets = (taxableIncome: number): { details: RTSTaxBracket[], total: number } => {
    const details: RTSTaxBracket[] = [];
    let remainingIncome = taxableIncome;
    let totalRTS = 0;

    for (const bracket of rtsBrackets.filter(b => b)) {
      if (remainingIncome <= 0) break;

      const minAmount = bracket.min_amount || 0;
      const maxAmount = bracket.max_amount;

      let bracketTaxableAmount = 0;

      if (maxAmount === null) {
        bracketTaxableAmount = remainingIncome;
      } else {
        const bracketRange = maxAmount - minAmount;
        bracketTaxableAmount = Math.min(remainingIncome, bracketRange);
      }

      if (bracketTaxableAmount > 0) {
        const taxAmount = bracketTaxableAmount * (bracket.rate / 100);
        totalRTS += taxAmount;

        details.push({
          ...bracket,
          taxable_amount: bracketTaxableAmount,
          tax_amount: taxAmount
        });

        remainingIncome -= bracketTaxableAmount;
      }
    }

    return { details, total: totalRTS };
  };

  const calculatePayroll = () => {
    const totalGross = Number(formData.gross_salary) + Number(formData.bonuses) + Number(formData.overtime_pay);
    const cnssEmployee = totalGross * 0.05; // 5%

    // Calculer le RTS par tranches
    const rtsCalculation = calculateRTSByBrackets(totalGross);
    const irpp = rtsCalculation.total;

    // Stocker les détails RTS pour affichage
    setRtsDetails(rtsCalculation.details);

    const netSalary = totalGross - cnssEmployee - irpp - Number(formData.other_deductions) - Number(formData.unpaid_leave_deduction);
    const cnssEmployer = totalGross * 0.18; // 18%
    const versementForfaitaire = totalGross * 0.06; // 6%
    const onfpp = totalGross * 0.015; // 1.5%
    const totalEmployerCost = totalGross + cnssEmployer + versementForfaitaire + onfpp;

    // Préparer les champs RTS individuels pour la base de données
    const rtsFields = {
      rts_5_percent: rtsCalculation.details.find(d => d.rate === 5)?.tax_amount || 0,
      rts_8_percent: rtsCalculation.details.find(d => d.rate === 8)?.tax_amount || 0,
      rts_10_percent: rtsCalculation.details.find(d => d.rate === 10)?.tax_amount || 0,
      rts_15_percent: rtsCalculation.details.find(d => d.rate === 15)?.tax_amount || 0,
      rts_20_percent: rtsCalculation.details.find(d => d.rate === 20)?.tax_amount || 0,
    };

    setFormData(prev => ({
      ...prev,
      cnss_employee: cnssEmployee,
      irpp: irpp,
      ...rtsFields,
      net_salary: netSalary,
      cnss_employer: cnssEmployer,
      versement_forfaitaire: versementForfaitaire,
      onfpp: onfpp,
      total_employer_cost: totalEmployerCost
    }));
  };

  const fetchData = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        // Fetch company info including manager_title
        const { data: companyData } = await supabase
          .from('companies')
          .select('*')
          .eq('id', profileData.company_id)
          .maybeSingle();

        if (companyData) {
          setCompanyInfo(companyData);

          // Charger les tranches RTS
          const { data: bracketsData } = await supabase
            .from('rts_tax_brackets')
            .select('*')
            .eq('company_id', profileData.company_id)
            .eq('active', true)
            .order('order_index');

          if (bracketsData && bracketsData.length > 0) {
            setRtsBrackets(bracketsData);
          }

          setFormData(prev => ({
            ...prev,
            company_name: companyData.name || '',
            company_address: companyData.address || '',
            company_rccm: companyData.registration_number || companyData.rccm || '',
            company_cnss: companyData.company_cnss_number || '',
            company_logo_url: companyData.logo_url || ''
          }));
          setLogoPreview(companyData.logo_url || '');
        }

        // Fetch employees
        const { data: employeesData } = await supabase
          .from('employees')
          .select('*')
          .eq('company_id', profileData.company_id)
          .eq('status', 'active')
          .order('first_name', { ascending: true });

        // Fetch payrolls
        const { data: payrollsData } = await supabase
          .from('payroll_slips')
          .select('*')
          .eq('company_id', profileData.company_id)
          .order('created_at', { ascending: false });

        setEmployees(employeesData || []);
        setPayrolls(payrollsData || []);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleEmployeeChange = async (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    if (employee) {
      // Calculer l'ancienneté
      let seniorityYears = 0;
      let seniorityMonths = 0;

      if (employee.hire_date) {
        const hireDate = new Date(employee.hire_date);
        const periodDate = new Date(formData.period_year, formData.period_month - 1, 1);

        const yearsDiff = periodDate.getFullYear() - hireDate.getFullYear();
        const monthsDiff = periodDate.getMonth() - hireDate.getMonth();

        if (monthsDiff < 0) {
          seniorityYears = yearsDiff - 1;
          seniorityMonths = 12 + monthsDiff;
        } else {
          seniorityYears = yearsDiff;
          seniorityMonths = monthsDiff;
        }

        // Ajuster si nécessaire pour les cas négatifs
        if (seniorityYears < 0) {
          seniorityYears = 0;
          seniorityMonths = 0;
        }
      }

      // Charger les informations de congés
      let leaveData = {
        leave_entitlement: 0,
        leave_taken: 0,
        leave_balance: 0
      };

      try {
        const { data: leaveBalance } = await supabase
          .from('employee_leave_balance')
          .select('*')
          .eq('employee_id', employeeId)
          .eq('year', formData.period_year)
          .single();

        if (leaveBalance) {
          leaveData = {
            leave_entitlement: Number(leaveBalance.leave_entitlement || 0),
            leave_taken: Number(leaveBalance.leave_taken || 0),
            leave_balance: Number(leaveBalance.leave_balance || 0)
          };
        }
      } catch (error) {
        // Pas de données de congés, utiliser les valeurs par défaut
      }

      setFormData(prev => ({
        ...prev,
        employee_id: employeeId,
        employee_number: employee.employee_number || '',
        employee_name: `${employee.first_name} ${employee.last_name}`,
        employee_phone: employee.phone || '',
        position: formatPosition(employee.position || ''),
        employment_type: employee.employment_type || 'CDI',
        hire_date: employee.hire_date || '',
        seniority_years: seniorityYears,
        seniority_months: seniorityMonths,
        gross_salary: employee.salary || 0,
        ...leaveData
      }));
    }
  };

  const recalculateSeniority = (hireDate: string, periodYear: number, periodMonth: number) => {
    if (!hireDate) return { years: 0, months: 0 };

    const hireDateObj = new Date(hireDate);
    const periodDate = new Date(periodYear, periodMonth - 1, 1);

    const yearsDiff = periodDate.getFullYear() - hireDateObj.getFullYear();
    const monthsDiff = periodDate.getMonth() - hireDateObj.getMonth();

    let seniorityYears = 0;
    let seniorityMonths = 0;

    if (monthsDiff < 0) {
      seniorityYears = yearsDiff - 1;
      seniorityMonths = 12 + monthsDiff;
    } else {
      seniorityYears = yearsDiff;
      seniorityMonths = monthsDiff;
    }

    // Ajuster si nécessaire pour les cas négatifs
    if (seniorityYears < 0) {
      seniorityYears = 0;
      seniorityMonths = 0;
    }

    return { years: seniorityYears, months: seniorityMonths };
  };

  const handlePeriodChange = (field: 'period_month' | 'period_year', value: number) => {
    const newData = { ...formData, [field]: value };

    // Recalculer l'ancienneté si on a une date d'embauche
    if (formData.hire_date) {
      const seniority = recalculateSeniority(
        formData.hire_date,
        field === 'period_year' ? value : formData.period_year,
        field === 'period_month' ? value : formData.period_month
      );
      newData.seniority_years = seniority.years;
      newData.seniority_months = seniority.months;
    }

    setFormData(newData);
  };

  const generateSlipNumber = () => {
    return `PAIE-${Date.now().toString().slice(-8)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      if (editingPayroll) {
        const { error } = await supabase
          .from('payroll_slips')
          .update({
            ...formData,
            employee_code: formData.employee_number,
            contract_type: formData.employment_type
          })
          .eq('id', editingPayroll.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('payroll_slips')
          .insert([{
            ...formData,
            employee_code: formData.employee_number,
            contract_type: formData.employment_type,
            company_id: profileData.company_id,
            slip_number: generateSlipNumber(),
            status: 'draft'
          }]);

        if (error) throw error;
      }

      await fetchData();
      setShowForm(false);
      setEditingPayroll(null);
      resetForm();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const resetForm = () => {
    setFormData(prev => ({
      ...prev,
      employee_id: '',
      period_month: currentMonth,
      period_year: currentYear,
      // Garder les infos de l'entreprise déjà chargées
      company_name: companyInfo?.name || prev.company_name,
      company_address: companyInfo?.address || prev.company_address,
      company_rccm: companyInfo?.rccm || prev.company_rccm,
      company_cnss: companyInfo?.company_cnss_number || prev.company_cnss,
      company_logo_url: companyInfo?.logo_url || prev.company_logo_url,
      employee_number: '',
      employee_name: '',
      employee_phone: '',
      position: '',
      employment_type: 'CDI',
      base_hours: 173.33,
      gross_salary: 0,
      bonuses: 0,
      overtime_pay: 0,
      cnss_employee: 0,
      irpp: 0,
      rts_5_percent: 0,
      rts_8_percent: 0,
      rts_10_percent: 0,
      rts_15_percent: 0,
      rts_20_percent: 0,
      other_deductions: 0,
      other_deductions_label: '',
      net_salary: 0,
      cnss_employer: 0,
      versement_forfaitaire: 0,
      onfpp: 0,
      total_employer_cost: 0,
      payment_method: 'bank_transfer',
      observations: ''
    }));
    setLogoPreview(companyInfo?.logo_url || logoPreview);
    setEditingPayroll(null);
  };

  const validatePayroll = async (payrollId: string) => {
    try {
      const { error } = await supabase
        .from('payroll_slips')
        .update({ status: 'validated' })
        .eq('id', payrollId);

      if (error) throw error;

      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleEdit = (payroll: any) => {
    setEditingPayroll(payroll);
    setFormData({
      employee_id: payroll.employee_id,
      period_month: payroll.period_month,
      period_year: payroll.period_year,
      company_name: payroll.company_name,
      company_address: payroll.company_address,
      company_rccm: payroll.company_rccm,
      company_cnss: payroll.company_cnss,
      company_logo_url: payroll.company_logo_url,
      employee_number: payroll.employee_number,
      employee_name: payroll.employee_name,
      employee_phone: payroll.employee_phone || '',
      position: formatPosition(payroll.position),
      employment_type: payroll.employment_type,
      base_hours: payroll.base_hours,
      gross_salary: payroll.gross_salary,
      bonuses: payroll.bonuses,
      overtime_pay: payroll.overtime_pay,
      cnss_employee: payroll.cnss_employee,
      irpp: payroll.irpp,
      rts_5_percent: payroll.rts_5_percent || 0,
      rts_8_percent: payroll.rts_8_percent || 0,
      rts_10_percent: payroll.rts_10_percent || 0,
      rts_15_percent: payroll.rts_15_percent || 0,
      rts_20_percent: payroll.rts_20_percent || 0,
      other_deductions: payroll.other_deductions,
      other_deductions_label: payroll.other_deductions_label,
      net_salary: payroll.net_salary,
      cnss_employer: payroll.cnss_employer,
      versement_forfaitaire: payroll.versement_forfaitaire || 0,
      onfpp: payroll.onfpp || 0,
      total_employer_cost: payroll.total_employer_cost,
      payment_method: payroll.payment_method,
      observations: payroll.observations
    });
    setLogoPreview(payroll.company_logo_url || '');
    setShowForm(true);
    setOpenMenuId(null);
  };

  const handleDelete = async (payrollId: string) => {
    if (!confirm('Voulez-vous vraiment supprimer ce bulletin de paie ?')) return;

    try {
      const { error } = await supabase
        .from('payroll_slips')
        .delete()
        .eq('id', payrollId);

      if (error) throw error;

      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleSendToEmployee = async (payrollId: string) => {
    alert('Fonctionnalité d\'envoi par email à venir');
    setOpenMenuId(null);
  };

  const handleChangeStatus = (payroll: any) => {
    setStatusPayroll(payroll);
    setShowStatusModal(true);
    setOpenMenuId(null);
  };

  const updateStatus = async (newStatus: string) => {
    if (!statusPayroll) return;

    try {
      const { error } = await supabase
        .from('payroll_slips')
        .update({ status: newStatus })
        .eq('id', statusPayroll.id);

      if (error) throw error;

      fetchData();
      setShowStatusModal(false);
      setStatusPayroll(null);
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  // Function to get or create verification code for payroll
  const getOrCreateVerificationCode = async (payrollId: string): Promise<string> => {
    try {
      // Check if verification already exists
      const { data: existingVerification, error: fetchError } = await supabase
        .from('payroll_verifications')
        .select('verification_code')
        .eq('payroll_id', payrollId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (existingVerification) {
        return existingVerification.verification_code;
      }

      // Generate new verification code
      const { data: codeData, error: codeError } = await supabase
        .rpc('generate_payroll_verification_code');

      if (codeError) throw codeError;

      const verificationCode = codeData;

      // Insert verification record
      const { error: insertError } = await supabase
        .from('payroll_verifications')
        .insert({
          payroll_id: payrollId,
          verification_code: verificationCode
        });

      if (insertError) throw insertError;

      return verificationCode;
    } catch (error: any) {
            throw error;
    }
  };

  const viewPDF = async (payrollId: string) => {
    setGeneratingPdf(true);
    try {
      const payroll = payrolls.find(p => p.id === payrollId);
      if (!payroll) return;

      const jsPDF = (await import('jspdf')).default;
      const doc = new jsPDF();

      const months = ['Janvier', 'Fevrier', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Aout', 'Septembre', 'Octobre', 'Novembre', 'Decembre'];

      const formatAmount = (amount: number) => {
        return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      };

      // Calculate dates
      const startDate = `01/${String(payroll.period_month).padStart(2, '0')}/${payroll.period_year}`;
      const lastDay = new Date(payroll.period_year, payroll.period_month, 0).getDate();
      const endDate = `${lastDay}/${String(payroll.period_month).padStart(2, '0')}/${payroll.period_year}`;
      const paymentDate = endDate;

      // Title with blue border
      doc.setDrawColor(35, 98, 176);
      doc.setLineWidth(0.8);
      doc.rect(50, 8, 110, 12, 'S');

      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('Bulletin de Paie', 105, 16, { align: 'center' });

      // Header section - 2 columns
      let yPos = 30;
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');

      // Left column - Company info
      doc.text('Entreprise :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.company_name, 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Siege social :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.company_address || '', 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('RCCM :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.company_rccm || '', 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('CNSS :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.company_cnss || '', 40, yPos);

      // Right column - Dates
      yPos = 25;
      doc.setFont(undefined, 'bold');
      doc.text('Date de debut :', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(startDate, 165, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Date de fin :', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(endDate, 165, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Date de paiement:', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(paymentDate, 165, yPos);

      // Employee info section - 2 columns
      yPos = 50;

      // Left column
      doc.setFont(undefined, 'bold');
      doc.text('Nom :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.employee_name, 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Poste :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(formatPosition(payroll.position), 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Taux horaire :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.hourly_rate ? formatAmount(payroll.hourly_rate) : '0', 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Telephone :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.employee_phone || '', 40, yPos);

      // Right column
      yPos = 50;
      doc.setFont(undefined, 'bold');
      doc.text('Matricule :', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.employee_number, 165, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('CNSS :', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.employee_cnss || '', 165, yPos);

      yPos += 5;
      if (payroll.hire_date) {
        doc.setFont(undefined, 'bold');
        doc.text('Date d\'entree :', 130, yPos);
        doc.setFont(undefined, 'normal');
        const hireDate = new Date(payroll.hire_date);
        doc.text(hireDate.toLocaleDateString('fr-FR'), 165, yPos);
        yPos += 5;
      }

      doc.setFont(undefined, 'bold');
      doc.text('Anciennete :', 130, yPos);
      doc.setFont(undefined, 'normal');
      const seniorityYears = payroll.seniority_years || 0;
      const seniorityMonths = payroll.seniority_months || 0;
      const totalYears = seniorityYears + (seniorityMonths / 10);
      doc.text(`${totalYears.toFixed(1)} an`, 165, yPos);

      // Main table - Elements de salaire
      yPos = 75;
      const tableStartY = yPos;
      const colWidths = [70, 20, 20, 35, 35];
      const tableX = 15;

      // Draw table border
      doc.setDrawColor(150, 150, 150);
      doc.setLineWidth(0.3);

      // Header
      doc.setFillColor(229, 229, 229);
      doc.rect(tableX, yPos, colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4], 7, 'F');

      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('Elements de salaire', tableX + 2, yPos + 5);

      // Sub-headers
      doc.text('Salarie', tableX + colWidths[0] + 18, yPos + 5, { align: 'center' });
      doc.text('Employeur', tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 17, yPos + 5, { align: 'center' });

      yPos += 7;

      // Column headers
      doc.setFillColor(245, 245, 245);
      doc.rect(tableX, yPos, colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4], 6, 'F');

      doc.setFontSize(8);
      doc.text('Nombre', tableX + colWidths[0] + 5, yPos + 4);
      doc.text('Taux', tableX + colWidths[0] + colWidths[1] + 5, yPos + 4);
      doc.text('Montant', tableX + colWidths[0] + colWidths[1] + colWidths[2] + 15, yPos + 4);
      doc.text('Montant', tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 15, yPos + 4);

      // Lignes verticales dans les sous-en-têtes
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.3);
      doc.line(tableX + colWidths[0], yPos, tableX + colWidths[0], yPos + 6);
      doc.line(tableX + colWidths[0] + colWidths[1], yPos, tableX + colWidths[0] + colWidths[1], yPos + 6);
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2], yPos, tableX + colWidths[0] + colWidths[1] + colWidths[2], yPos + 6);
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos + 6);

      yPos += 6;

      // Function to add a row
      const addRow = (label: string, nombre: string, taux: string, montantSalarie: string, montantEmployeur: string, bold: boolean = false) => {
        doc.setDrawColor(200, 200, 200);
        doc.line(tableX, yPos, tableX + 180, yPos);

        doc.setFont(undefined, bold ? 'bold' : 'normal');
        doc.text(label, tableX + 2, yPos + 4);

        if (nombre) doc.text(nombre, tableX + colWidths[0] + 10, yPos + 4, { align: 'right' });
        if (taux) doc.text(taux, tableX + colWidths[0] + colWidths[1] + 15, yPos + 4, { align: 'right' });
        if (montantSalarie) doc.text(montantSalarie, tableX + colWidths[0] + colWidths[1] + colWidths[2] + 30, yPos + 4, { align: 'right' });
        if (montantEmployeur) doc.text(montantEmployeur, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 30, yPos + 4, { align: 'right' });

        yPos += 6;
      };

      // Salary elements
      doc.setFont(undefined, 'normal');
      // Toujours afficher le salaire de base
      addRow('Salaire de base', '', '', formatAmount(payroll.gross_salary), '');

      // N'afficher que les lignes avec des valeurs
      if (payroll.bonuses && payroll.bonuses > 0) {
        addRow('Prime d\'efficacite', '', '', formatAmount(payroll.bonuses), '');
      }

      if (payroll.overtime_pay && payroll.overtime_pay > 0) {
        addRow('Heures supplementaires', '', '', formatAmount(payroll.overtime_pay), '');
      }
      addRow('Heures jour ferie journee (60%)', '', '', '', '');
      addRow('Heures jour ferie journee (100%)', '', '', '', '');

      // Gains Bruts
      const totalGains = payroll.gross_salary + payroll.bonuses + payroll.overtime_pay;
      addRow('Gains Bruts', '', '', formatAmount(totalGains), '', true);

      // Cotisations section
      yPos += 2;
      doc.setFillColor(240, 240, 240);
      doc.rect(tableX, yPos, 180, 6, 'F');
      doc.setFont(undefined, 'bold');
      doc.text('Cotisations sociales et retenues fiscales', tableX + 2, yPos + 4);
      yPos += 6;

      // Cotisations rows
      doc.setFont(undefined, 'normal');

      // Toujours afficher la CNSS salariale
      if (payroll.cnss_employee > 0) {
        addRow('CNSS part salariale', '', '5%', formatAmount(payroll.cnss_employee), '');
      }

      // Afficher les RTS en fonction des valeurs
      if (payroll.rts_5_percent && payroll.rts_5_percent > 0) {
        addRow('Taxe RTS a 5%', '', '5%', formatAmount(payroll.rts_5_percent), '');
      }
      if (payroll.rts_8_percent && payroll.rts_8_percent > 0) {
        addRow('Taxe RTS a 8%', '', '8%', formatAmount(payroll.rts_8_percent), '');
      }
      if (payroll.rts_10_percent && payroll.rts_10_percent > 0) {
        addRow('Taxe RTS a 10%', '', '10%', formatAmount(payroll.rts_10_percent), '');
      }
      if (payroll.rts_15_percent && payroll.rts_15_percent > 0) {
        addRow('Taxe RTS a 15%', '', '15%', formatAmount(payroll.rts_15_percent), '');
      }
      if (payroll.rts_20_percent && payroll.rts_20_percent > 0) {
        addRow('Taxe RTS a 20%', '', '20%', formatAmount(payroll.rts_20_percent), '');
      }

      // Charges patronales
      if (payroll.cnss_employer > 0) {
        addRow('CNSS part employeur', '', '18%', '', formatAmount(payroll.cnss_employer));
      }
      if (payroll.versement_forfaitaire && payroll.versement_forfaitaire > 0) {
        addRow('Versement forfaitaire', '', '6%', '', formatAmount(payroll.versement_forfaitaire));
      }
      if (payroll.onfpp && payroll.onfpp > 0) {
        addRow('ONFPP', '', '1,5%', '', formatAmount(payroll.onfpp));
      }

      // Total cotisations
      const rtsTotal = (payroll.rts_5_percent || 0) + (payroll.rts_8_percent || 0) + (payroll.rts_10_percent || 0) +
                       (payroll.rts_15_percent || 0) + (payroll.rts_20_percent || 0);
      const totalDeductions = (payroll.cnss_employee || 0) + rtsTotal;
      const totalEmployer = (payroll.cnss_employer || 0) + (payroll.versement_forfaitaire || 0) + (payroll.onfpp || 0);
      addRow('Total des cotisations et retenues fiscales', '', '', formatAmount(totalDeductions), formatAmount(totalEmployer), true);

      // Draw table border
      doc.setDrawColor(150, 150, 150);
      doc.rect(tableX, tableStartY, 180, yPos - tableStartY);

      // Vertical lines - seules les colonnes principales montent jusqu'à l'en-tête principal
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.3);
      // Ligne après "Elements de salaire" (monte jusqu'en haut)
      doc.line(tableX + colWidths[0], tableStartY, tableX + colWidths[0], yPos);
      // Ligne avant "Employeur" (monte jusqu'en haut)
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], tableStartY, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos);
      // Lignes entre Nombre, Taux et Montant (commencent après l'en-tête principal)
      doc.line(tableX + colWidths[0] + colWidths[1], tableStartY + 7, tableX + colWidths[0] + colWidths[1], yPos);
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2], tableStartY + 7, tableX + colWidths[0] + colWidths[1] + colWidths[2], yPos);

      // Infos conges and Sommaire section
      yPos += 10;

      // Left box - Infos conges
      doc.setDrawColor(150, 150, 150);
      doc.rect(15, yPos, 85, 20);

      doc.setFillColor(229, 229, 229);
      doc.rect(15, yPos, 85, 6, 'F');
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('Infos conges', 17, yPos + 4);

      yPos += 6;
      doc.line(15, yPos, 100, yPos);

      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text('Pris', 35, yPos + 4);
      doc.text('Droit', 55, yPos + 4);
      doc.text('Balance', 75, yPos + 4);

      yPos += 6;
      doc.line(15, yPos, 100, yPos);

      const leaveEntitlement = payroll.leave_entitlement || 0;
      const leaveTaken = payroll.leave_taken || 0;
      const leaveBalance = payroll.leave_balance || leaveEntitlement - leaveTaken;

      doc.text(leaveTaken.toFixed(2), 35, yPos + 4, { align: 'center' });
      doc.text(leaveEntitlement.toFixed(2), 55, yPos + 4, { align: 'center' });
      doc.text(leaveBalance.toFixed(2), 75, yPos + 4, { align: 'center' });

      // Right box - Sommaire
      const sommY = yPos - 12;
      doc.rect(110, sommY, 85, 26);

      doc.setFillColor(229, 229, 229);
      doc.rect(110, sommY, 85, 6, 'F');
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('Sommaire', 112, sommY + 4);

      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text('Cumul salaires bruts : ' + formatAmount(totalGains), 112, sommY + 11);
      doc.text('Cumul heures normales: ' + Math.round(payroll.base_hours), 112, sommY + 16);

      // Calculate overtime hours if any
      const overtimeHours = payroll.overtime_pay > 0 && payroll.hourly_rate ? Math.round(payroll.overtime_pay / payroll.hourly_rate) : 0;
      doc.text('Cumul heures supplementaires : ' + overtimeHours, 112, sommY + 21);

      // Net salary section
      yPos += 20;
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.text('Salaire net a payer : ' + formatAmount(payroll.net_salary), 105, yPos, { align: 'center' });

      yPos += 7;
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text('Cumul salaires nets : ' + formatAmount(payroll.net_salary), 105, yPos, { align: 'center' });

      // Footer
      yPos += 10;
      doc.setFontSize(8);
      doc.setFont(undefined, 'italic');
      doc.text('Dans votre interet, et pour faire valoir vos droits, conservez ce bulletin de paie sans limitation de duree', 105, yPos, { align: 'center' });

      yPos += 5;
      doc.setFont(undefined, 'bold');
      if (payroll.bank_account_number) {
        doc.text('Virement bancaire sur le compte ' + payroll.bank_account_number, 105, yPos, { align: 'center' });
      }

      // QR Code for verification
      yPos += 10;
      const verificationCode = await getOrCreateVerificationCode(payroll.id);
      const appUrl = import.meta.env.VITE_APP_URL || import.meta.env.VITE_PUBLIC_URL || window.location.origin;
      const verificationUrl = `${appUrl}/verify-payroll?code=${verificationCode}`;

      const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 150,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      });

      doc.addImage(qrCodeDataUrl, 'PNG', 15, yPos, 20, 20);
      doc.setFontSize(6);
      doc.setFont(undefined, 'normal');
      doc.text('Scannez pour verifier', 16, yPos + 22);
      doc.text('Code: ' + verificationCode, 16, yPos + 25);

      // Open PDF in new window instead of downloading
      const pdfBlob = doc.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      window.open(pdfUrl, '_blank');

      setOpenMenuId(null);
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const generatePDF = async (payrollId: string) => {
    setGeneratingPdf(true);
    try {
      const payroll = payrolls.find(p => p.id === payrollId);
      if (!payroll) return;

      const jsPDF = (await import('jspdf')).default;
      const doc = new jsPDF();

      const months = ['Janvier', 'Fevrier', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Aout', 'Septembre', 'Octobre', 'Novembre', 'Decembre'];

      const formatAmount = (amount: number) => {
        return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      };

      // Calculate dates
      const startDate = `01/${String(payroll.period_month).padStart(2, '0')}/${payroll.period_year}`;
      const lastDay = new Date(payroll.period_year, payroll.period_month, 0).getDate();
      const endDate = `${lastDay}/${String(payroll.period_month).padStart(2, '0')}/${payroll.period_year}`;
      const paymentDate = endDate;

      // Title with blue border
      doc.setDrawColor(35, 98, 176);
      doc.setLineWidth(0.8);
      doc.rect(50, 8, 110, 12, 'S');

      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('Bulletin de Paie', 105, 16, { align: 'center' });

      // Header section - 2 columns
      let yPos = 30;
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');

      // Left column - Company info
      doc.text('Entreprise :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.company_name, 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Siege social :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.company_address || '', 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('RCCM :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.company_rccm || '', 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('CNSS :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.company_cnss || '', 40, yPos);

      // Right column - Dates
      yPos = 25;
      doc.setFont(undefined, 'bold');
      doc.text('Date de debut :', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(startDate, 165, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Date de fin :', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(endDate, 165, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Date de paiement:', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(paymentDate, 165, yPos);

      // Employee info section - 2 columns
      yPos = 50;

      // Left column
      doc.setFont(undefined, 'bold');
      doc.text('Nom :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.employee_name, 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Poste :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(formatPosition(payroll.position), 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Taux horaire :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.hourly_rate ? formatAmount(payroll.hourly_rate) : '0', 40, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('Telephone :', 15, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.employee_phone || '', 40, yPos);

      // Right column
      yPos = 50;
      doc.setFont(undefined, 'bold');
      doc.text('Matricule :', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.employee_number, 165, yPos);

      yPos += 5;
      doc.setFont(undefined, 'bold');
      doc.text('CNSS :', 130, yPos);
      doc.setFont(undefined, 'normal');
      doc.text(payroll.employee_cnss || '', 165, yPos);

      yPos += 5;
      if (payroll.hire_date) {
        doc.setFont(undefined, 'bold');
        doc.text('Date d\'entree :', 130, yPos);
        doc.setFont(undefined, 'normal');
        const hireDate = new Date(payroll.hire_date);
        doc.text(hireDate.toLocaleDateString('fr-FR'), 165, yPos);
        yPos += 5;
      }

      doc.setFont(undefined, 'bold');
      doc.text('Anciennete :', 130, yPos);
      doc.setFont(undefined, 'normal');
      const seniorityYears = payroll.seniority_years || 0;
      const seniorityMonths = payroll.seniority_months || 0;
      const totalYears = seniorityYears + (seniorityMonths / 10);
      doc.text(`${totalYears.toFixed(1)} an`, 165, yPos);

      // Main table - Elements de salaire
      yPos = 75;
      const tableStartY = yPos;
      const colWidths = [70, 20, 20, 35, 35];
      const tableX = 15;

      // Draw table border
      doc.setDrawColor(150, 150, 150);
      doc.setLineWidth(0.3);

      // Header
      doc.setFillColor(229, 229, 229);
      doc.rect(tableX, yPos, colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4], 7, 'F');

      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('Elements de salaire', tableX + 2, yPos + 5);

      // Sub-headers
      doc.text('Salarie', tableX + colWidths[0] + 18, yPos + 5, { align: 'center' });
      doc.text('Employeur', tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 17, yPos + 5, { align: 'center' });

      yPos += 7;

      // Column headers
      doc.setFillColor(245, 245, 245);
      doc.rect(tableX, yPos, colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4], 6, 'F');

      doc.setFontSize(8);
      doc.text('Nombre', tableX + colWidths[0] + 5, yPos + 4);
      doc.text('Taux', tableX + colWidths[0] + colWidths[1] + 5, yPos + 4);
      doc.text('Montant', tableX + colWidths[0] + colWidths[1] + colWidths[2] + 15, yPos + 4);
      doc.text('Montant', tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 15, yPos + 4);

      // Lignes verticales dans les sous-en-têtes
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.3);
      doc.line(tableX + colWidths[0], yPos, tableX + colWidths[0], yPos + 6);
      doc.line(tableX + colWidths[0] + colWidths[1], yPos, tableX + colWidths[0] + colWidths[1], yPos + 6);
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2], yPos, tableX + colWidths[0] + colWidths[1] + colWidths[2], yPos + 6);
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos + 6);

      yPos += 6;

      // Function to add a row
      const addRow = (label: string, nombre: string, taux: string, montantSalarie: string, montantEmployeur: string, bold: boolean = false) => {
        doc.setDrawColor(200, 200, 200);
        doc.line(tableX, yPos, tableX + 180, yPos);

        doc.setFont(undefined, bold ? 'bold' : 'normal');
        doc.text(label, tableX + 2, yPos + 4);

        if (nombre) doc.text(nombre, tableX + colWidths[0] + 10, yPos + 4, { align: 'right' });
        if (taux) doc.text(taux, tableX + colWidths[0] + colWidths[1] + 15, yPos + 4, { align: 'right' });
        if (montantSalarie) doc.text(montantSalarie, tableX + colWidths[0] + colWidths[1] + colWidths[2] + 30, yPos + 4, { align: 'right' });
        if (montantEmployeur) doc.text(montantEmployeur, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 30, yPos + 4, { align: 'right' });

        yPos += 6;
      };

      // Salary elements
      doc.setFont(undefined, 'normal');
      // Toujours afficher le salaire de base
      addRow('Salaire de base', '', '', formatAmount(payroll.gross_salary), '');

      // N'afficher que les lignes avec des valeurs
      if (payroll.bonuses && payroll.bonuses > 0) {
        addRow('Prime d\'efficacite', '', '', formatAmount(payroll.bonuses), '');
      }

      if (payroll.overtime_pay && payroll.overtime_pay > 0) {
        addRow('Heures supplementaires', '', '', formatAmount(payroll.overtime_pay), '');
      }
      addRow('Heures jour ferie journee (60%)', '', '', '', '');
      addRow('Heures jour ferie journee (100%)', '', '', '', '');

      // Gains Bruts
      const totalGains = payroll.gross_salary + payroll.bonuses + payroll.overtime_pay;
      addRow('Gains Bruts', '', '', formatAmount(totalGains), '', true);

      // Cotisations section
      yPos += 2;
      doc.setFillColor(240, 240, 240);
      doc.rect(tableX, yPos, 180, 6, 'F');
      doc.setFont(undefined, 'bold');
      doc.text('Cotisations sociales et retenues fiscales', tableX + 2, yPos + 4);
      yPos += 6;

      // Cotisations rows
      doc.setFont(undefined, 'normal');

      // Toujours afficher la CNSS salariale
      if (payroll.cnss_employee > 0) {
        addRow('CNSS part salariale', '', '5%', formatAmount(payroll.cnss_employee), '');
      }

      // Afficher les RTS en fonction des valeurs
      if (payroll.rts_5_percent && payroll.rts_5_percent > 0) {
        addRow('Taxe RTS a 5%', '', '5%', formatAmount(payroll.rts_5_percent), '');
      }
      if (payroll.rts_8_percent && payroll.rts_8_percent > 0) {
        addRow('Taxe RTS a 8%', '', '8%', formatAmount(payroll.rts_8_percent), '');
      }
      if (payroll.rts_10_percent && payroll.rts_10_percent > 0) {
        addRow('Taxe RTS a 10%', '', '10%', formatAmount(payroll.rts_10_percent), '');
      }
      if (payroll.rts_15_percent && payroll.rts_15_percent > 0) {
        addRow('Taxe RTS a 15%', '', '15%', formatAmount(payroll.rts_15_percent), '');
      }
      if (payroll.rts_20_percent && payroll.rts_20_percent > 0) {
        addRow('Taxe RTS a 20%', '', '20%', formatAmount(payroll.rts_20_percent), '');
      }

      // Charges patronales
      if (payroll.cnss_employer > 0) {
        addRow('CNSS part employeur', '', '18%', '', formatAmount(payroll.cnss_employer));
      }
      if (payroll.versement_forfaitaire && payroll.versement_forfaitaire > 0) {
        addRow('Versement forfaitaire', '', '6%', '', formatAmount(payroll.versement_forfaitaire));
      }
      if (payroll.onfpp && payroll.onfpp > 0) {
        addRow('ONFPP', '', '1,5%', '', formatAmount(payroll.onfpp));
      }

      // Total cotisations
      const rtsTotal = (payroll.rts_5_percent || 0) + (payroll.rts_8_percent || 0) + (payroll.rts_10_percent || 0) +
                       (payroll.rts_15_percent || 0) + (payroll.rts_20_percent || 0);
      const totalDeductions = (payroll.cnss_employee || 0) + rtsTotal;
      const totalEmployer = (payroll.cnss_employer || 0) + (payroll.versement_forfaitaire || 0) + (payroll.onfpp || 0);
      addRow('Total des cotisations et retenues fiscales', '', '', formatAmount(totalDeductions), formatAmount(totalEmployer), true);

      // Draw table border
      doc.setDrawColor(150, 150, 150);
      doc.rect(tableX, tableStartY, 180, yPos - tableStartY);

      // Vertical lines - seules les colonnes principales montent jusqu'à l'en-tête principal
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.3);
      // Ligne après "Elements de salaire" (monte jusqu'en haut)
      doc.line(tableX + colWidths[0], tableStartY, tableX + colWidths[0], yPos);
      // Ligne avant "Employeur" (monte jusqu'en haut)
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], tableStartY, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos);
      // Lignes entre Nombre, Taux et Montant (commencent après l'en-tête principal)
      doc.line(tableX + colWidths[0] + colWidths[1], tableStartY + 7, tableX + colWidths[0] + colWidths[1], yPos);
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2], tableStartY + 7, tableX + colWidths[0] + colWidths[1] + colWidths[2], yPos);

      // Infos conges and Sommaire section
      yPos += 10;

      // Left box - Infos conges
      doc.setDrawColor(150, 150, 150);
      doc.rect(15, yPos, 85, 20);

      doc.setFillColor(229, 229, 229);
      doc.rect(15, yPos, 85, 6, 'F');
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('Infos conges', 17, yPos + 4);

      yPos += 6;
      doc.line(15, yPos, 100, yPos);

      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text('Pris', 35, yPos + 4);
      doc.text('Droit', 55, yPos + 4);
      doc.text('Balance', 75, yPos + 4);

      yPos += 6;
      doc.line(15, yPos, 100, yPos);

      const leaveEntitlement = payroll.leave_entitlement || 0;
      const leaveTaken = payroll.leave_taken || 0;
      const leaveBalance = payroll.leave_balance || leaveEntitlement - leaveTaken;

      doc.text(leaveTaken.toFixed(2), 35, yPos + 4, { align: 'center' });
      doc.text(leaveEntitlement.toFixed(2), 55, yPos + 4, { align: 'center' });
      doc.text(leaveBalance.toFixed(2), 75, yPos + 4, { align: 'center' });

      // Right box - Sommaire
      const sommY = yPos - 12;
      doc.rect(110, sommY, 85, 26);

      doc.setFillColor(229, 229, 229);
      doc.rect(110, sommY, 85, 6, 'F');
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('Sommaire', 112, sommY + 4);

      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text('Cumul salaires bruts : ' + formatAmount(totalGains), 112, sommY + 11);
      doc.text('Cumul heures normales: ' + Math.round(payroll.base_hours), 112, sommY + 16);

      // Calculate overtime hours if any
      const overtimeHours = payroll.overtime_pay > 0 && payroll.hourly_rate ? Math.round(payroll.overtime_pay / payroll.hourly_rate) : 0;
      doc.text('Cumul heures supplementaires : ' + overtimeHours, 112, sommY + 21);

      // Net salary section
      yPos += 20;
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.text('Salaire net a payer : ' + formatAmount(payroll.net_salary), 105, yPos, { align: 'center' });

      yPos += 7;
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text('Cumul salaires nets : ' + formatAmount(payroll.net_salary), 105, yPos, { align: 'center' });

      // Footer
      yPos += 10;
      doc.setFontSize(8);
      doc.setFont(undefined, 'italic');
      doc.text('Dans votre interet, et pour faire valoir vos droits, conservez ce bulletin de paie sans limitation de duree', 105, yPos, { align: 'center' });

      yPos += 5;
      doc.setFont(undefined, 'bold');
      if (payroll.bank_account_number) {
        doc.text('Virement bancaire sur le compte ' + payroll.bank_account_number, 105, yPos, { align: 'center' });
      }

      // QR Code for verification
      yPos += 10;
      const verificationCode = await getOrCreateVerificationCode(payroll.id);
      const appUrl = import.meta.env.VITE_APP_URL || import.meta.env.VITE_PUBLIC_URL || window.location.origin;
      const verificationUrl = `${appUrl}/verify-payroll?code=${verificationCode}`;

      const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 150,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      });

      doc.addImage(qrCodeDataUrl, 'PNG', 15, yPos, 20, 20);
      doc.setFontSize(6);
      doc.setFont(undefined, 'normal');
      doc.text('Scannez pour verifier', 16, yPos + 22);
      doc.text('Code: ' + verificationCode, 16, yPos + 25);

      // Save PDF
      doc.save(`Bulletin-Paie-${payroll.employee_name}-${months[payroll.period_month - 1]}-${payroll.period_year}.pdf`);
      setOpenMenuId(null);
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion de la paie</h2>
          <p className="text-gray-600 mt-1">Créez et gérez les bulletins de paie</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouveau bulletin de paie
        </button>
      </div>

      <div className="grid gap-4">
        {payrolls.map((payroll) => (
          <div key={payroll.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <DollarSign size={24} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{payroll.employee_name}</h3>
                  <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                    <span>{months[payroll.period_month - 1]} {payroll.period_year}</span>
                    <span>{formatPosition(payroll.position)}</span>
                    <span className="font-medium text-blue-600">
                      Net: {payroll.net_salary.toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  payroll.status === 'paid' ? 'bg-green-100 text-green-800' :
                  payroll.status === 'validated' ? 'bg-blue-100 text-blue-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {payroll.status === 'paid' ? 'Payé' :
                   payroll.status === 'validated' ? 'Validé' : 'Brouillon'}
                </span>
                {payroll.status === 'draft' && (
                  <button
                    onClick={() => validatePayroll(payroll.id)}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                    title="Valider"
                  >
                    <CheckCircle size={20} />
                  </button>
                )}
                <button
                  onClick={() => viewPDF(payroll.id)}
                  className={`p-2 rounded-lg ${
                    payroll.status === 'validated' || payroll.status === 'paid'
                      ? 'text-blue-600 hover:bg-blue-50'
                      : 'text-gray-400 cursor-not-allowed'
                  }`}
                  disabled={payroll.status === 'draft' || generatingPdf}
                  title="Voir le bulletin"
                >
                  <Eye size={20} />
                </button>
                <button
                  onClick={() => generatePDF(payroll.id)}
                  className={`p-2 rounded-lg ${
                    payroll.status === 'validated' || payroll.status === 'paid'
                      ? 'text-blue-600 hover:bg-blue-50'
                      : 'text-gray-400 cursor-not-allowed'
                  }`}
                  disabled={payroll.status === 'draft' || generatingPdf}
                  title="Télécharger PDF"
                >
                  <Download size={20} />
                </button>
                <div className="relative">
                  <button
                    onClick={() => setOpenMenuId(openMenuId === payroll.id ? null : payroll.id)}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                    title="Actions"
                  >
                    <MoreVertical size={20} />
                  </button>
                  {openMenuId === payroll.id && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                      <button
                        onClick={() => handleEdit(payroll)}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <Edit2 size={16} />
                        Modifier
                      </button>
                      <button
                        onClick={() => handleChangeStatus(payroll)}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <RefreshCw size={16} />
                        Changer le statut
                      </button>
                      <button
                        onClick={() => handleSendToEmployee(payroll.id)}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                      >
                        <Send size={16} />
                        Envoyer au salarié
                      </button>
                      <button
                        onClick={() => handleDelete(payroll.id)}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <Trash2 size={16} />
                        Supprimer
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {payrolls.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-xl">
            <DollarSign size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600">Aucun bulletin de paie</p>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 sticky top-0 z-10" style={{ backgroundColor: '#2362B0' }}>
              <h2 className="text-2xl font-bold text-white">
                {editingPayroll ? 'Modifier le bulletin de paie' : 'Nouveau bulletin de paie'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-2 gap-6">
                {/* 1️⃣ Informations de l'entreprise */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Building2 size={20} className="text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Informations de l'entreprise</h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Logo</label>
                      <div className="flex items-center gap-4">
                        {logoPreview && (
                          <img src={logoPreview} alt="Logo" className="w-20 h-20 object-contain border rounded-lg" />
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Raison sociale *</label>
                      <input
                        type="text"
                        required
                        value={formData.company_name}
                        onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Adresse</label>
                      <input
                        type="text"
                        value={formData.company_address}
                        onChange={(e) => setFormData({ ...formData, company_address: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">RCCM</label>
                        <input
                          type="text"
                          value={formData.company_rccm}
                          readOnly
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                          title="Ce champ est automatiquement rempli depuis vos paramètres généraux"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">N° CNSS</label>
                        <input
                          type="text"
                          value={formData.company_cnss}
                          onChange={(e) => setFormData({ ...formData, company_cnss: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Période *</label>
                        <select
                          required
                          value={formData.period_month}
                          onChange={(e) => handlePeriodChange('period_month', Number(e.target.value))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          {months.map((month, index) => (
                            <option key={index} value={index + 1}>{month}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Année *</label>
                        <input
                          type="number"
                          required
                          value={formData.period_year}
                          onChange={(e) => handlePeriodChange('period_year', Number(e.target.value))}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2️⃣ Informations du salarié */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <User size={20} className="text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Informations du salarié</h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Salarié *</label>
                      <select
                        required
                        value={formData.employee_id}
                        onChange={(e) => handleEmployeeChange(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Sélectionner un salarié</option>
                        {employees.map(emp => (
                          <option key={emp.id} value={emp.id}>
                            {emp.first_name} {emp.last_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Matricule</label>
                      <input
                        type="text"
                        readOnly
                        value={formData.employee_number}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Nom & Prénom</label>
                      <input
                        type="text"
                        readOnly
                        value={formData.employee_name}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Poste</label>
                      <input
                        type="text"
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Type de contrat *</label>
                        <select
                          required
                          value={formData.employment_type}
                          onChange={(e) => setFormData({ ...formData, employment_type: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="CDI">CDI</option>
                          <option value="CDD">CDD</option>
                          <option value="Stage">Stage</option>
                          <option value="Freelance">Freelance</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Base horaire</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.base_hours}
                          onChange={(e) => setFormData({ ...formData, base_hours: Number(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Date d'entrée</label>
                        <input
                          type="date"
                          readOnly
                          value={formData.hire_date ? new Date(formData.hire_date).toISOString().split('T')[0] : ''}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Ancienneté</label>
                        <input
                          type="text"
                          readOnly
                          value={formData.hire_date ? `${formData.seniority_years} an${formData.seniority_years > 1 ? 's' : ''} et ${formData.seniority_months} mois` : 'N/A'}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-blue-50 text-blue-900 font-medium"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3️⃣ Rémunération & retenues */}
                <div className="bg-gray-50 rounded-xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Coins size={20} className="text-blue-600" />
                      <h3 className="text-lg font-semibold text-gray-900">Rémunération & retenues</h3>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Salaire de base *</label>
                        <input
                          type="number"
                          required
                          value={formData.gross_salary}
                          onChange={(e) => setFormData({ ...formData, gross_salary: Number(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      {/* Bouton pour gérer les primes et indemnités détaillées */}
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <ListPlus size={20} className="text-blue-600" />
                            <span className="font-medium text-gray-900">Primes, indemnités & heures supplémentaires</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowItemsModal(true)}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                          >
                            Gérer les détails
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-sm">
                          <div>
                            <span className="text-gray-600">Indemnités: </span>
                            <span className="font-medium text-gray-900">
                              {payrollItems.filter(i => i.category === 'allowance').reduce((sum, i) => sum + i.amount, 0).toLocaleString()} GNF
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Primes: </span>
                            <span className="font-medium text-gray-900">
                              {payrollItems.filter(i => i.category === 'bonus').reduce((sum, i) => sum + i.amount, 0).toLocaleString()} GNF
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Heures sup.: </span>
                            <span className="font-medium text-gray-900">
                              {payrollItems.filter(i => i.category === 'overtime').reduce((sum, i) => sum + i.amount, 0).toLocaleString()} GNF
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Total Primes (calculé)</label>
                          <input
                            type="number"
                            value={formData.bonuses}
                            readOnly
                            disabled
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Total Heures sup. (calculé)</label>
                          <input
                            type="number"
                            value={formData.overtime_pay}
                            readOnly
                            disabled
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                          />
                        </div>
                      </div>

                      <div className="border-t border-gray-300 pt-4">
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">CNSS salarié (5%)</label>
                          <input
                            type="number"
                            readOnly
                            value={formData.cnss_employee.toFixed(2)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                          />
                        </div>

                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-3">Retenue à la Source (RTS) - Détails par tranche</label>
                          {rtsDetails.length > 0 ? (
                            <div className="space-y-2 bg-blue-50 p-4 rounded-lg border border-blue-200">
                              {rtsDetails.map((detail, index) => (
                                <div key={index} className="flex justify-between items-center text-sm">
                                  <div className="flex-1">
                                    <span className="font-medium text-gray-700">{detail.bracket_name}</span>
                                    <span className="text-gray-500 ml-2">
                                      ({formatAmount(detail.taxable_amount || 0)} {currency} × {detail.rate}%)
                                    </span>
                                  </div>
                                  <span className="font-semibold text-blue-700">
                                    {formatAmount(detail.tax_amount || 0)} {currency}
                                  </span>
                                </div>
                              ))}
                              <div className="border-t border-blue-300 pt-2 mt-2">
                                <div className="flex justify-between items-center font-bold text-blue-900">
                                  <span>Total RTS</span>
                                  <span>{formatAmount(formData.irpp)} {currency}</span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-center text-gray-500 text-sm">
                              Calcul automatique basé sur les tranches RTS configurées
                            </div>
                          )}
                        </div>

                        <div className="mt-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Autres retenues</label>
                          <input
                            type="text"
                            placeholder="Libellé"
                            value={formData.other_deductions_label}
                            onChange={(e) => setFormData({ ...formData, other_deductions_label: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 mb-2"
                          />
                          <input
                            type="number"
                            placeholder="Montant"
                            value={formData.other_deductions}
                            onChange={(e) => setFormData({ ...formData, other_deductions: Number(e.target.value) })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <div className="border-t border-gray-300 pt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Net à payer</label>
                        <input
                          type="number"
                          readOnly
                          value={formData.net_salary.toFixed(2)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-blue-50 text-blue-900 font-bold text-lg"
                        />
                      </div>
                    </div>
                  </div>

                {/* 4️⃣ Charges employeur & finalisation */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                  <div className="flex items-center gap-2 mb-4">
                    <FileText size={20} className="text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">Charges employeur & finalisation</h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">CNSS employeur (18%)</label>
                      <input
                        type="number"
                        readOnly
                        value={formData.cnss_employer.toFixed(2)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Versement forfaitaire (6%)</label>
                      <input
                        type="number"
                        readOnly
                        value={formData.versement_forfaitaire.toFixed(2)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">ONFPP (1.5%)</label>
                      <input
                        type="number"
                        readOnly
                        value={formData.onfpp.toFixed(2)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Coût total employeur</label>
                      <input
                        type="number"
                        readOnly
                        value={formData.total_employer_cost.toFixed(2)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-green-50 text-green-900 font-bold text-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Mode de paiement *</label>
                      <select
                        required
                        value={formData.payment_method}
                        onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="bank_transfer">Virement bancaire</option>
                        <option value="check">Chèque</option>
                        <option value="cash">Espèces</option>
                        <option value="mobile_money">Lengo Pay</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Observations</label>
                      <textarea
                        value={formData.observations}
                        onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                        rows={4}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Notes ou remarques..."
                      />
                    </div>

                    <div className="border-t border-gray-300 pt-4 space-y-2">
                      <p className="text-sm text-gray-600 italic">
                        Après avoir créé le bulletin, vous pourrez :
                      </p>
                      <ul className="text-sm text-gray-600 space-y-1 ml-4">
                        <li>• Générer le PDF officiel</li>
                        <li>• Télécharger le bulletin</li>
                        <li>• L'envoyer au salarié</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 5️⃣ Informations congés */}
                <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-xl p-4 border border-green-200 max-h-[220px] overflow-y-auto">
                    <div className="flex items-center gap-2 mb-3">
                      <CalendarCheck size={18} className="text-green-600" />
                      <h3 className="text-base font-semibold text-gray-900">Informations congés</h3>
                      <div className="group relative ml-2">
                        <Info size={14} className="text-blue-600 cursor-help" />
                        <div className="invisible group-hover:visible absolute left-0 top-6 bg-gray-800 text-white text-xs rounded p-2 w-64 z-50">
                          <p className="font-medium mb-1">Données provenant de "Gestion des Congés & Absences"</p>
                          <p className="mb-1">• Ces informations sont en lecture seule</p>
                          <p className="mb-1">• Gérez les congés depuis le module dédié</p>
                          <p>• Les retenues sont calculées automatiquement</p>
                        </div>
                      </div>
                    </div>

                    {formData.leave_entitlement > 0 || formData.leave_taken > 0 ? (
                      <>
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                              Droit (jours)
                            </label>
                            <div className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900">
                              {formData.leave_entitlement.toFixed(2)}
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                              Pris (jours)
                            </label>
                            <div className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900">
                              {formData.leave_taken.toFixed(2)}
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                              Balance (jours)
                            </label>
                            <div className={`px-3 py-2 border rounded-lg font-semibold text-sm ${
                              formData.leave_balance > 0
                                ? 'bg-green-50 border-green-300 text-green-700'
                                : formData.leave_balance === 0
                                ? 'bg-gray-50 border-gray-300 text-gray-700'
                                : 'bg-red-50 border-red-300 text-red-700'
                            }`}>
                              {formData.leave_balance.toFixed(2)}
                            </div>
                          </div>
                        </div>

                        {formData.leave_balance < 0 && (
                          <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-lg">
                            <div className="flex items-start gap-2">
                              <Info size={14} className="text-red-600 mt-0.5" />
                              <div className="text-xs">
                                <p className="font-medium text-red-900">Congés dépassés : retenue sur salaire</p>
                                <p className="text-red-700 mt-0.5">
                                  Jours non payés : <strong>{formData.unpaid_leave_days.toFixed(2)}</strong> jour(s)
                                </p>
                                <p className="text-red-700">
                                  Retenue estimée : <strong>{formData.unpaid_leave_deduction.toLocaleString()} {currency}</strong>
                                  <span className="text-xs ml-1">(base {formData.gross_salary} / 26j)</span>
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {formData.leave_balance === 0 && formData.leave_entitlement > 0 && (
                          <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                            <div className="flex items-start gap-2">
                              <CheckCircle size={14} className="text-blue-600 mt-0.5" />
                              <p className="text-xs text-blue-900">
                                Tous les congés accordés ont été pris. Aucun impact sur le salaire.
                              </p>
                            </div>
                          </div>
                        )}

                        {formData.leave_balance > 0 && (
                          <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded-lg">
                            <div className="flex items-start gap-2">
                              <CheckCircle size={14} className="text-green-600 mt-0.5" />
                              <p className="text-xs text-green-900">
                                <strong>{formData.leave_balance.toFixed(2)}</strong> jour(s) de congé restant(s) non pris.
                              </p>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center py-6">
                        <CalendarCheck size={32} className="mx-auto text-gray-400 mb-2" />
                        <p className="text-sm text-gray-500">
                          Aucune information de congés disponible pour cet employé.
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Gérez les congés depuis "Gestion des Congés & Absences"
                        </p>
                      </div>
                    )}
                </div>

              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingPayroll ? 'Mettre à jour' : 'Créer le bulletin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStatusModal && statusPayroll && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-6 border-b border-gray-200" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-xl font-bold text-white mb-0">Changer le statut</h3>
            </div>
            <div className="p-6">
            <p className="text-sm text-gray-600 mb-4">
              Bulletin de paie de <strong>{statusPayroll.employee_name}</strong>
            </p>
            <p className="text-sm text-gray-600 mb-6">
              Statut actuel: <strong className={`${
                statusPayroll.status === 'paid' ? 'text-green-600' :
                statusPayroll.status === 'validated' ? 'text-blue-600' :
                'text-gray-600'
              }`}>
                {statusPayroll.status === 'paid' ? 'Payé' :
                 statusPayroll.status === 'validated' ? 'Validé' : 'Brouillon'}
              </strong>
            </p>

            <div className="space-y-3">
              <button
                onClick={() => updateStatus('draft')}
                disabled={statusPayroll.status === 'draft'}
                className={`w-full px-4 py-3 rounded-lg text-left flex items-center justify-between ${
                  statusPayroll.status === 'draft'
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span>Brouillon</span>
                {statusPayroll.status === 'draft' && <span className="text-sm">(Actuel)</span>}
              </button>

              <button
                onClick={() => updateStatus('validated')}
                disabled={statusPayroll.status === 'validated'}
                className={`w-full px-4 py-3 rounded-lg text-left flex items-center justify-between ${
                  statusPayroll.status === 'validated'
                    ? 'bg-blue-100 text-blue-400 cursor-not-allowed'
                    : 'bg-blue-50 hover:bg-blue-100 text-blue-700'
                }`}
              >
                <span>Validé</span>
                {statusPayroll.status === 'validated' && <span className="text-sm">(Actuel)</span>}
              </button>

              <button
                onClick={() => updateStatus('paid')}
                disabled={statusPayroll.status === 'paid'}
                className={`w-full px-4 py-3 rounded-lg text-left flex items-center justify-between ${
                  statusPayroll.status === 'paid'
                    ? 'bg-green-100 text-green-400 cursor-not-allowed'
                    : 'bg-green-50 hover:bg-green-100 text-green-700'
                }`}
              >
                <span>Payé</span>
                {statusPayroll.status === 'paid' && <span className="text-sm">(Actuel)</span>}
              </button>
            </div>

            <button
              onClick={() => {
                setShowStatusModal(false);
                setStatusPayroll(null);
              }}
              className="w-full mt-6 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Annuler
            </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de gestion des primes et indemnités détaillées */}
      {showItemsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Gestion des primes, indemnités et heures supplémentaires
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Ajoutez et gérez les éléments détaillés du bulletin de paie
                </p>
              </div>
              <button
                onClick={() => setShowItemsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <PayrollItemsManager
                items={payrollItems}
                onItemsChange={setPayrollItems}
                employeeHourlyRate={formData.gross_salary / (formData.base_hours || 173.33)}
                baseSalary={formData.gross_salary}
              />
            </div>

            <div className="border-t p-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowItemsModal(false)}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  // Calculer les totaux et mettre à jour formData
                  const totalAllowances = payrollItems
                    .filter(i => i.category === 'allowance')
                    .reduce((sum, i) => sum + i.amount, 0);
                  const totalBonuses = payrollItems
                    .filter(i => i.category === 'bonus')
                    .reduce((sum, i) => sum + i.amount, 0);
                  const totalOvertime = payrollItems
                    .filter(i => i.category === 'overtime')
                    .reduce((sum, i) => sum + i.amount, 0);
                  const totalDeductions = payrollItems
                    .filter(i => i.category === 'deduction')
                    .reduce((sum, i) => sum + i.amount, 0);

                  setFormData({
                    ...formData,
                    bonuses: totalAllowances + totalBonuses,
                    overtime_pay: totalOvertime,
                    other_deductions: formData.other_deductions + totalDeductions
                  });

                  setShowItemsModal(false);
                }}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Valider et appliquer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
