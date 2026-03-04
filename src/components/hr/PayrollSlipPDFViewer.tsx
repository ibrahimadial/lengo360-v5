import { useState, useEffect } from 'react';
import { X, Download, Loader } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { loadImageAsBase64 } from '../../utils/imageToBase64';
import QRCode from 'qrcode';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface PayrollSlipPDFViewerProps {
  slipId: string;
  onClose: () => void;
}

interface PayrollSlipDetails {
  id: string;
  slip_number: string;
  period_month: number;
  period_year: number;
  gross_salary: number;
  net_salary: number;
  bonuses: number;
  overtime_pay: number;
  cnss_employee: number;
  irpp: number;
  irpp_rate: number;
  rts_5_percent?: number;
  rts_8_percent?: number;
  rts_10_percent?: number;
  rts_15_percent?: number;
  rts_20_percent?: number;
  other_deductions: number;
  other_deductions_label?: string;
  cnss_employer: number;
  versement_forfaitaire?: number;
  onfpp?: number;
  total_employer_cost: number;
  status: string;
  created_at: string;
  company_name: string;
  company_address?: string;
  company_rccm?: string;
  company_cnss?: string;
  company_logo_url?: string;
  employee_code: string;
  employee_name: string;
  employee_phone?: string;
  employee_cnss?: string;
  position: string;
  contract_type: string;
  employment_type?: string;
  hire_date?: string;
  seniority_years?: number;
  seniority_months?: number;
  base_hours: number;
  hourly_rate?: number;
  leave_entitlement?: number;
  leave_taken?: number;
  leave_balance?: number;
  unpaid_leave_days?: number;
  unpaid_leave_deduction?: number;
  payment_method?: string;
  bank_account_number?: string;
  observations?: string;
}

export default function PayrollSlipPDFViewer({ slipId, onClose }: PayrollSlipPDFViewerProps) {
  const [loading, setLoading] = useState(true);
  const [slipData, setSlipData] = useState<PayrollSlipDetails | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [error, setError] = useState<string>('');
  const { currency } = useCompanyCurrency();

  useEffect(() => {
    fetchSlipData();

    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [slipId]);

  const formatPosition = (position: string) => {
    if (!position) return '';
    return position.replace(/_/g, ' ');
  };

  const getOrCreateVerificationCode = async (payrollId: string): Promise<string> => {
    try {
      const { data: existingVerification, error: fetchError } = await supabase
        .from('payroll_verifications')
        .select('verification_code')
        .eq('payroll_id', payrollId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (existingVerification) {
        return existingVerification.verification_code;
      }

      const { data: codeData, error: codeError } = await supabase
        .rpc('generate_payroll_verification_code');

      if (codeError) throw codeError;

      const verificationCode = codeData;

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

  const fetchSlipData = async () => {
    try {
      setLoading(true);
      setError('');

      const { data: slip, error: fetchError } = await supabase
        .from('payroll_slips')
        .select('*')
        .eq('id', slipId)
        .single();

      if (fetchError) {
        throw new Error(`Erreur de chargement: ${fetchError.message}`);
      }

      if (!slip) {
        throw new Error('Bulletin de paie introuvable');
      }

      let employeePhone = '';
      if (slip.employee_id) {
        const { data: employee } = await supabase
          .from('employees')
          .select('phone')
          .eq('id', slip.employee_id)
          .single();

        employeePhone = employee?.phone || '';
      }

      const slipWithPhone = {
        ...slip,
        employee_phone: employeePhone
      };

      setSlipData(slipWithPhone as PayrollSlipDetails);
      await generatePDF(slipWithPhone as PayrollSlipDetails);
    } catch (err: any) {
      setError(err.message || 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = async (payroll: PayrollSlipDetails) => {
    try {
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

      // Title
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('Bulletin de Paie', 105, 15, { align: 'center' });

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
      doc.text(payroll.employee_code, 165, yPos);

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
      const tableWidth = colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4]; // 180

      // Header principal - Une seule ligne avec 3 sections
      doc.setFillColor(229, 229, 229);
      doc.rect(tableX, yPos, tableWidth, 7, 'F');
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');

      // "Elements de salaire"
      doc.text('Elements de salaire', tableX + 2, yPos + 5);

      // "Salarie" (centré sur les colonnes Nombre + Taux + Montant)
      const salarieCenterX = tableX + colWidths[0] + (colWidths[1] + colWidths[2] + colWidths[3]) / 2;
      doc.text('Salarie', salarieCenterX, yPos + 5, { align: 'center' });

      // "Employeur" (centré)
      const employeurCenterX = tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] / 2;
      doc.text('Employeur', employeurCenterX, yPos + 5, { align: 'center' });

      // Lignes verticales sur cette première ligne
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.3);
      // Ligne après "Elements de salaire"
      doc.line(tableX + colWidths[0], yPos, tableX + colWidths[0], yPos + 7);
      // Ligne avant "Employeur"
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos + 7);

      // Ligne horizontale après l'en-tête principal
      doc.setDrawColor(150, 150, 150);
      doc.line(tableX, yPos + 7, tableX + tableWidth, yPos + 7);

      yPos += 7;

      // Sub-headers - "Nombre", "Taux", "Montant" sous "Salarie"
      doc.setFillColor(245, 245, 245);
      doc.rect(tableX, yPos, tableWidth, 6, 'F');

      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text('Nombre', tableX + colWidths[0] + 10, yPos + 4, { align: 'center' });
      doc.text('Taux', tableX + colWidths[0] + colWidths[1] + 10, yPos + 4, { align: 'center' });
      doc.text('Montant', tableX + colWidths[0] + colWidths[1] + colWidths[2] + 17.5, yPos + 4, { align: 'center' });
      doc.text('Montant', tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 17.5, yPos + 4, { align: 'center' });

      // Lignes verticales dans les sous-en-têtes
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.3);
      // Ligne après "Elements de salaire" (continue)
      doc.line(tableX + colWidths[0], yPos, tableX + colWidths[0], yPos + 6);
      // Ligne entre Nombre et Taux
      doc.line(tableX + colWidths[0] + colWidths[1], yPos, tableX + colWidths[0] + colWidths[1], yPos + 6);
      // Ligne entre Taux et Montant Salarié
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2], yPos, tableX + colWidths[0] + colWidths[1] + colWidths[2], yPos + 6);
      // Ligne avant Montant Employeur (continue)
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPos + 6);

      // Ligne horizontale après les sous-en-têtes
      doc.setDrawColor(150, 150, 150);
      doc.line(tableX, yPos + 6, tableX + tableWidth, yPos + 6);

      yPos += 6;

      // Function to add a row
      const addRow = (label: string, nombre: string, taux: string, montantSalarie: string, montantEmployeur: string, bold: boolean = false) => {
        // Ligne horizontale de séparation
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.3);
        doc.line(tableX, yPos, tableX + tableWidth, yPos);

        // Texte de la ligne
        doc.setFontSize(9);
        doc.setFont(undefined, bold ? 'bold' : 'normal');
        doc.text(label, tableX + 2, yPos + 4);

        // Colonnes Salarié - N'afficher QUE si valeur existe (pas de tirets)
        if (nombre) doc.text(nombre, tableX + colWidths[0] + 10, yPos + 4, { align: 'right' });
        if (taux) doc.text(taux, tableX + colWidths[0] + colWidths[1] + 15, yPos + 4, { align: 'right' });
        if (montantSalarie) doc.text(montantSalarie, tableX + colWidths[0] + colWidths[1] + colWidths[2] + 30, yPos + 4, { align: 'right' });

        // Colonne Employeur
        if (montantEmployeur) doc.text(montantEmployeur, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 30, yPos + 4, { align: 'right' });

        yPos += 6;
      };

      // ===== ÉLÉMENTS DE SALAIRE =====
      doc.setFont(undefined, 'normal');

      // Toujours afficher le salaire de base
      addRow('Salaire de base', '', '', formatAmount(payroll.gross_salary), '');

      // N'afficher que les lignes avec des valeurs
      if (payroll.bonuses > 0) {
        addRow('Prime d\'efficacite', '', '', formatAmount(payroll.bonuses), '');
      }

      if (payroll.overtime_pay > 0) {
        addRow('Heures supplementaires', '', '', formatAmount(payroll.overtime_pay), '');
      }

      // Gains Bruts
      const totalGains = payroll.gross_salary + (payroll.bonuses || 0) + (payroll.overtime_pay || 0);
      addRow('Gains Bruts', '', '', formatAmount(totalGains), '', true);

      // Espace avant cotisations
      yPos += 2;

      // ===== COTISATIONS SOCIALES ET RETENUES FISCALES =====
      doc.setFont(undefined, 'bold');
      addRow('Cotisations sociales et retenues fiscales', '', '', '', '', true);

      // Cotisations rows
      doc.setFont(undefined, 'normal');

      // Toujours afficher la CNSS salariale
      if (payroll.cnss_employee > 0) {
        addRow('CNSS part salariale', '', '5%', formatAmount(payroll.cnss_employee), '');
      }

      // Afficher les RTS en fonction des valeurs
      if (payroll.rts_5_percent > 0) {
        addRow('Taxe RTS a 5%', '', '5%', formatAmount(payroll.rts_5_percent), '');
      }
      if (payroll.rts_8_percent > 0) {
        addRow('Taxe RTS a 8%', '', '8%', formatAmount(payroll.rts_8_percent), '');
      }
      if (payroll.rts_10_percent > 0) {
        addRow('Taxe RTS a 10%', '', '10%', formatAmount(payroll.rts_10_percent), '');
      }
      if (payroll.rts_15_percent > 0) {
        addRow('Taxe RTS a 15%', '', '15%', formatAmount(payroll.rts_15_percent), '');
      }
      if (payroll.rts_20_percent > 0) {
        addRow('Taxe RTS a 20%', '', '20%', formatAmount(payroll.rts_20_percent), '');
      }

      // Déduction pour congés sans solde
      if (payroll.unpaid_leave_deduction && payroll.unpaid_leave_deduction > 0) {
        addRow('Conge sans solde', '', '', formatAmount(payroll.unpaid_leave_deduction), '');
      }

      // Autres déductions
      if (payroll.other_deductions > 0) {
        const label = payroll.other_deductions_label || 'Autres deductions';
        addRow(label, '', '', formatAmount(payroll.other_deductions), '');
      }

      // Charges patronales
      if (payroll.cnss_employer > 0) {
        addRow('CNSS part employeur', '', '18%', '', formatAmount(payroll.cnss_employer));
      }
      if (payroll.versement_forfaitaire > 0) {
        addRow('Versement forfaitaire', '', '6%', '', formatAmount(payroll.versement_forfaitaire));
      }
      if (payroll.onfpp > 0) {
        addRow('ONFPP', '', '1,5%', '', formatAmount(payroll.onfpp));
      }

      // Total cotisations
      const rtsTotal = (payroll.rts_5_percent || 0) + (payroll.rts_8_percent || 0) + (payroll.rts_10_percent || 0) +
                       (payroll.rts_15_percent || 0) + (payroll.rts_20_percent || 0);
      const totalDeductions = (payroll.cnss_employee || 0) + rtsTotal + (payroll.unpaid_leave_deduction || 0) + (payroll.other_deductions || 0);
      const totalEmployer = (payroll.cnss_employer || 0) + (payroll.versement_forfaitaire || 0) + (payroll.onfpp || 0);
      addRow('Total des cotisations et retenues fiscales', '', '', formatAmount(totalDeductions), formatAmount(totalEmployer), true);

      // Ligne de fermeture du tableau
      const tableEndY = yPos;
      doc.setDrawColor(150, 150, 150);
      doc.setLineWidth(0.3);
      doc.line(tableX, tableEndY, tableX + tableWidth, tableEndY);

      // ===== BORDURES VERTICALES PRINCIPALES =====
      // Ces lignes descendent de l'en-tête jusqu'à la fin du tableau
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.3);

      // Bordure gauche du tableau
      doc.line(tableX, tableStartY, tableX, tableEndY);

      // Bordure droite du tableau
      doc.line(tableX + tableWidth, tableStartY, tableX + tableWidth, tableEndY);

      // Ligne après "Elements de salaire" (monte jusqu'à l'en-tête principal)
      doc.line(tableX + colWidths[0], tableStartY, tableX + colWidths[0], tableEndY);

      // Ligne avant "Employeur" (monte jusqu'à l'en-tête principal)
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], tableStartY, tableX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], tableEndY);

      // Lignes entre Nombre, Taux et Montant (commencent après l'en-tête principal, à partir des sous-en-têtes)
      doc.line(tableX + colWidths[0] + colWidths[1], tableStartY + 7, tableX + colWidths[0] + colWidths[1], tableEndY);
      doc.line(tableX + colWidths[0] + colWidths[1] + colWidths[2], tableStartY + 7, tableX + colWidths[0] + colWidths[1] + colWidths[2], tableEndY);

      // Bordure du tableau (rectangle complet pour renforcer les contours)
      doc.setDrawColor(150, 150, 150);
      doc.setLineWidth(0.5);
      doc.rect(tableX, tableStartY, tableWidth, tableEndY - tableStartY, 'S')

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
      doc.text('Droit', 35, yPos + 4);
      doc.text('Pris', 55, yPos + 4);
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
      doc.rect(110, sommY, 85, 20);

      doc.setFillColor(229, 229, 229);
      doc.rect(110, sommY, 85, 6, 'F');
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.text('Sommaire', 112, sommY + 4);

      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text('Cumul salaires bruts : ' + formatAmount(totalGains), 112, sommY + 11);
      doc.text('Cumul salaires nets : ' + formatAmount(payroll.net_salary), 112, sommY + 16);
      doc.text('Cumul heures normales: ' + Math.round(payroll.base_hours), 112, sommY + 21);

      // Calculate overtime hours if any
      const overtimeHours = payroll.overtime_pay > 0 && payroll.hourly_rate ? Math.round(payroll.overtime_pay / payroll.hourly_rate) : 0;
      doc.text('Cumul heures supplementaires : ' + overtimeHours, 112, sommY + 26);

      // Net salary section
      yPos += 20;
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.text('Salaire net a payer', 15, yPos);
      doc.setFontSize(16);
      doc.text(formatAmount(payroll.net_salary), 100, yPos);

      yPos += 7;
      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text('Cumul salaires nets : ' + formatAmount(payroll.net_salary), 15, yPos);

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

      // Convert to blob for display
      const pdfBlob = doc.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      setPdfUrl(url);
    } catch (err: any) {
      setError('Erreur lors de la generation du PDF: ' + err.message);
      throw err;
    }
  };

  const handleDownload = () => {
    if (!slipData) return;

    const months = ['Janvier', 'Fevrier', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Aout', 'Septembre', 'Octobre', 'Novembre', 'Decembre'];
    const filename = `bulletin-paie-${slipData.employee_name}-${months[slipData.period_month - 1]}-${slipData.period_year}.pdf`;

    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = filename;
    link.click();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div>
            <h3 className="text-xl font-bold text-gray-900">Bulletin de Paie</h3>
            {slipData && (
              <p className="text-sm text-gray-600 mt-1">
                {slipData.employee_name} - {slipData.period_month}/{slipData.period_year}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              disabled={!pdfUrl}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download size={18} />
              Telecharger
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden p-6 bg-gray-50">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <Loader className="animate-spin text-blue-600 mx-auto mb-4" size={48} />
                <p className="text-gray-600">Generation du bulletin en cours...</p>
              </div>
            </div>
          ) : error ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-md">
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
                  <p className="text-red-800 font-semibold mb-2">Erreur lors de la generation du PDF</p>
                  <p className="text-sm text-red-600">{error}</p>
                </div>
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          ) : pdfUrl ? (
            <iframe
              src={pdfUrl}
              className="w-full h-full rounded-lg border border-gray-200 bg-white shadow-inner"
              title="Bulletin de Paie PDF"
            />
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <p className="text-gray-500 mb-4">Aucun PDF disponible</p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
