import { useState, useEffect, useRef } from 'react';
import { Plus, Search, Edit, Trash2, Eye, FileText, User, Users, X, UserPlus, MoreVertical, Loader2, Key, RefreshCw, Mail, Phone, Calendar, Briefcase, MapPin, UserCheck, UserX, UserMinus, Grid3x3, List, FileDown, Coins } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Employee {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  national_id?: string;
  social_security_number?: string;
  position: string;
  department_id: string;
  store_id?: string;
  hire_date: string;
  contract_end_date?: string;
  employment_type: string;
  status: string;
  salary: number;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  notes?: string;
  has_user_account?: boolean;
  workplace_departments?: { name: string };
  created_at?: string;
  updated_at?: string;
  company_id?: string;
}

export default function EmployeeManager() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<{skill_id: string, proficiency_level: string, years_of_experience: number}[]>([]);
  const [availableSkills, setAvailableSkills] = useState<{id: string, name: string}[]>([]);
  const [skillLevels, setSkillLevels] = useState<{id: string, code: string, label: string, color_class: string}[]>([]);
  const [showSkillLevelModal, setShowSkillLevelModal] = useState(false);
  const [pendingSkillId, setPendingSkillId] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState('beginner');
  const [selectedYears, setSelectedYears] = useState(0);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<{id: string, name: string}[]>([]);
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [availableChannels, setAvailableChannels] = useState<{id: string, name: string}[]>([]);
  const [availableStores, setAvailableStores] = useState<{id: string, name: string, city: string}[]>([]);
  const [employeeHasUserAccount, setEmployeeHasUserAccount] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isCustomEmployeeNumber, setIsCustomEmployeeNumber] = useState(false);
  const [companyBusinessType, setCompanyBusinessType] = useState<string>('');
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    employee_number: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    gender: 'male',
    address: '',
    city: '',
    postal_code: '',
    country: 'Guinée',
    national_id: '',
    social_security_number: '',
    cnss_number: '',
    hire_date: '',
    contract_end_date: '',
    employment_type: 'full_time',
    position: '',
    department_id: null as string | null,
    store_id: null as string | null,
    salary: 0,
    base_hours: 173.33,
    leave_entitlement: 30,
    payment_method: 'bank_transfer',
    bank_name: '',
    bank_account_number: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    notes: ''
  });

  const employmentTypeLabels: { [key: string]: string } = {
    'full_time': 'CDI (Temps plein)',
    'part_time': 'Temps partiel',
    'contract': 'CDD (Contrat)',
    'internship': 'Stage'
  };

  const positionLabels: { [key: string]: string } = {
    'dg': 'Directeur Général (DG)',
    'rh': 'Responsable RH',
    'manager': 'Manager',
    'chef_equipe': 'Chef d\'équipe',
    'comptable': 'Comptable',
    'commercial': 'Commercial',
    'vendeur': 'Vendeur',
    'technicien': 'Technicien',
    'assistant': 'Assistant',
    'stagiaire': 'Stagiaire',
    'developpeur_full_stack': 'Développeur Full Stack',
    'developpeur_frontend': 'Développeur Front-end',
    'developpeur_backend': 'Développeur Back-end',
    'developpeur_mobile': 'Développeur Mobile',
    'ingenieur_logiciel': 'Ingénieur Logiciel',
    'developpeur_wordpress': 'Développeur WordPress',
    'developpeur_api': 'Développeur API',
    'administrateur_systemes': 'Administrateur Systèmes',
    'administrateur_reseau': 'Administrateur Réseau',
    'ingenieur_devops': 'Ingénieur DevOps',
    'ingenieur_cloud': 'Ingénieur Cloud',
    'architecte_infrastructure': 'Architecte Infrastructure',
    'charge_communication': 'Chargé de Communication',
    'responsable_communication': 'Responsable Communication',
    'directeur_communication': 'Directeur de la Communication',
    'community_manager': 'Community Manager',
    'social_media_manager': 'Social Media Manager',
    'charge_relations_publiques': 'Chargé de Relations Publiques',
    'attache_presse': 'Attaché de Presse',
    'responsable_relations_presse': 'Responsable Relations Presse',
    'content_manager': 'Content Manager',
    'redacteur_web': 'Rédacteur Web',
    'copywriter': 'Copywriter',
    'autre': 'Autre'
  };

  useEffect(() => {
    fetchEmployees();
    fetchSkills();
    fetchSkillLevels();
    fetchDepartments();
    fetchChannels();
    fetchStores();
    fetchCompanyBusinessType();
  }, [user]);

  useEffect(() => {
    filterEmployees();
  }, [employees, searchTerm, statusFilter]);

  useEffect(() => {
    if (showForm && !selectedEmployee && !isCustomEmployeeNumber) {
      generateEmployeeCode();
    }
  }, [showForm, selectedEmployee, formData.first_name, formData.last_name, isCustomEmployeeNumber]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdownId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const fetchSkills = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data, error } = await supabase
          .from('skills')
          .select('id, name')
          .eq('company_id', profileData.company_id)
          .order('name', { ascending: true });

        if (error) throw error;
        setAvailableSkills(data || []);
      }
    } catch (error: any) {
    }
  };

  const fetchSkillLevels = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data, error } = await supabase
          .from('skill_levels')
          .select('id, code, label, color_class')
          .eq('company_id', profileData.company_id)
          .order('order_index');

        if (error) throw error;
        setSkillLevels(data || []);
      }
    } catch (error: any) {
    }
  };

  const fetchDepartments = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data, error } = await supabase
          .from('workplace_departments')
          .select('id, name')
          .eq('company_id', profileData.company_id)
          .eq('active', true)
          .order('name', { ascending: true });

        if (error) throw error;
        setAvailableDepartments(data || []);
      }
    } catch (error: any) {
    }
  };

  const fetchChannels = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        // Charger tous les canaux de la company (partagés, non spécifiques à un département)
        const { data: channels, error: channelsError } = await supabase
          .from('workplace_channels')
          .select('id, name')
          .eq('company_id', profileData.company_id)
          .order('name', { ascending: true });

        if (channelsError) throw channelsError;

        setAvailableChannels(channels || []);
      }
    } catch (error: any) {
    }
  };

  const fetchStores = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data, error } = await supabase
          .from('warehouses')
          .select('id, name, city')
          .eq('company_id', profileData.company_id)
          .eq('type', 'store')
          .eq('pos_enabled', true)
          .eq('is_active', true)
          .order('name', { ascending: true });

        if (error) throw error;
        setAvailableStores(data || []);
      }
    } catch (error: any) {
          }
  };

  const fetchCompanyBusinessType = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data, error } = await supabase
          .from('companies')
          .select('business_type')
          .eq('id', profileData.company_id)
          .maybeSingle();

        if (error) throw error;
        setCompanyBusinessType(data?.business_type || '');
      }
    } catch (error: any) {
          }
  };

  const generateEmployeeCode = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { count } = await supabase
          .from('employees')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', profileData.company_id);

        const nextNumber = (count || 0) + 1;
        const firstLetter = formData.first_name.substring(0, 1).toUpperCase() || 'X';
        const secondLetter = formData.last_name.substring(0, 1).toUpperCase() || 'X';
        const newCode = `${firstLetter}${secondLetter}${String(nextNumber).padStart(4, '0')}`;
        setFormData(prev => ({ ...prev, employee_number: newCode }));
      }
    } catch (error) {
    }
  };

  const checkEmployeeUserAccounts = async (employees: Employee[]) => {
    if (employees.length === 0) return [];

    try {
      const employeeIds = employees.map(e => e.id).filter(Boolean);

      if (employeeIds.length === 0) return employees;

      const { data: profiles } = await supabase
        .from('profiles')
        .select('employee_id')
        .in('employee_id', employeeIds)
        .not('employee_id', 'is', null);

      const employeeIdsWithAccounts = new Set(
        (profiles || []).map(p => p.employee_id).filter(Boolean)
      );

      return employees.map(emp => {
        const hasAccount = employeeIdsWithAccounts.has(emp.id);
        return {
          ...emp,
          has_user_account: hasAccount
        };
      });
    } catch (error) {
      return employees.map(emp => ({
        ...emp,
        has_user_account: false
      }));
    }
  };

  const fetchEmployees = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data, error } = await supabase
          .from('employees')
          .select(`
            *,
            workplace_departments(name)
          `)
          .eq('company_id', profileData.company_id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        const employeesWithAccountStatus = await checkEmployeeUserAccounts(data || []);
        setEmployees(employeesWithAccountStatus);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterEmployees = () => {
    let filtered = employees;

    if (searchTerm) {
      filtered = filtered.filter(emp =>
        emp.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employee_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.position.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(emp => emp.status === statusFilter);
    }

    setFilteredEmployees(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        setIsSubmitting(false);
        return;
      }

      // Nettoyer les données: convertir les chaînes vides en null pour les champs UUID
      const cleanedFormData = {
        ...formData,
        department_id: formData.department_id || null,
        store_id: formData.store_id || null,
        contract_end_date: formData.contract_end_date || null,
        date_of_birth: formData.date_of_birth || null
      };

      if (selectedEmployee) {
        const { error } = await supabase
          .from('employees')
          .update({ ...cleanedFormData, updated_at: new Date().toISOString() })
          .eq('id', selectedEmployee.id);

        if (error) throw error;

        await supabase
          .from('employee_skills')
          .delete()
          .eq('employee_id', selectedEmployee.id);

        if (selectedSkills.length > 0) {
          const skillsToInsert = selectedSkills.map(skill => ({
            employee_id: selectedEmployee.id,
            skill_id: skill.skill_id,
            proficiency_level: skill.proficiency_level,
            years_of_experience: skill.years_of_experience
          }));

          await supabase
            .from('employee_skills')
            .insert(skillsToInsert);
        }

        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('employee_id', selectedEmployee.id)
          .maybeSingle();

        if (existingProfile) {
          await supabase
            .from('profiles')
            .update({ role: formData.position })
            .eq('id', existingProfile.id);

          await supabase
            .from('workplace_department_members')
            .delete()
            .eq('user_id', existingProfile.id);

          if (selectedDepartments.length > 0) {
            const deptMemberships = selectedDepartments.map(deptId => ({
              department_id: deptId,
              user_id: existingProfile.id
            }));

            await supabase
              .from('workplace_department_members')
              .insert(deptMemberships);
          }

          await supabase
            .from('workplace_channel_members')
            .delete()
            .eq('user_id', existingProfile.id);

          if (selectedChannels.length > 0) {
            const channelMemberships = selectedChannels.map(channelId => ({
              channel_id: channelId,
              user_id: existingProfile.id,
              role: 'member'
            }));

            await supabase
              .from('workplace_channel_members')
              .upsert(channelMemberships, {
                onConflict: 'channel_id,user_id',
                ignoreDuplicates: false
              });
          }
        }
      } else {
        const dataToInsert = { ...cleanedFormData, company_id: profileData.company_id, status: 'active' };

        const { error: employeeError } = await supabase
          .from('employees')
          .insert([dataToInsert]);

        if (employeeError) throw employeeError;

        const { data: employeeData } = await supabase
          .from('employees')
          .select('id, employee_number, first_name, last_name, email, phone, position, department_id, hire_date, employment_type, status, salary')
          .eq('employee_number', formData.employee_number)
          .eq('company_id', profileData.company_id)
          .maybeSingle();

        if (employeeData) {
          if (selectedSkills.length > 0) {
            const skillsToInsert = selectedSkills.map(skill => ({
              employee_id: employeeData.id,
              skill_id: skill.skill_id,
              proficiency_level: skill.proficiency_level,
              years_of_experience: skill.years_of_experience
            }));

            await supabase
              .from('employee_skills')
              .insert(skillsToInsert);
          }

          // Pour un nouvel employé, on ne peut pas assigner les départements/canaux
          // car il n'a pas encore de compte utilisateur (user_id)
          // L'assignation se fera automatiquement lors de la création du compte utilisateur
          // ou lors de la modification de l'employé s'il a déjà un compte
        }
      }

      fetchEmployees();
      resetForm();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (employee: Employee) => {
    setSelectedEmployee(employee);

    try {
      const { data: fullEmployeeData, error: employeeError } = await supabase
        .from('employees')
        .select('*')
        .eq('id', employee.id)
        .maybeSingle();

      if (employeeError) throw employeeError;

      setFormData({
        employee_number: fullEmployeeData?.employee_number || employee.employee_number,
        first_name: fullEmployeeData?.first_name || employee.first_name,
        last_name: fullEmployeeData?.last_name || employee.last_name,
        email: fullEmployeeData?.email || employee.email || '',
        phone: fullEmployeeData?.phone || employee.phone || '',
        date_of_birth: fullEmployeeData?.date_of_birth || '',
        gender: fullEmployeeData?.gender || 'male',
        address: fullEmployeeData?.address || '',
        city: fullEmployeeData?.city || '',
        postal_code: fullEmployeeData?.postal_code || '',
        country: fullEmployeeData?.country || 'Guinée',
        national_id: fullEmployeeData?.national_id || '',
        social_security_number: fullEmployeeData?.social_security_number || '',
        cnss_number: fullEmployeeData?.cnss_number || '',
        hire_date: fullEmployeeData?.hire_date || employee.hire_date,
        contract_end_date: fullEmployeeData?.contract_end_date || '',
        employment_type: fullEmployeeData?.employment_type || employee.employment_type,
        position: fullEmployeeData?.position || employee.position,
        department_id: fullEmployeeData?.department_id || employee.department_id || null,
        store_id: fullEmployeeData?.store_id || null,
        salary: fullEmployeeData?.salary || employee.salary,
        base_hours: fullEmployeeData?.base_hours || 173.33,
        leave_entitlement: fullEmployeeData?.leave_entitlement || 30,
        payment_method: fullEmployeeData?.payment_method || 'bank_transfer',
        bank_name: fullEmployeeData?.bank_name || '',
        bank_account_number: fullEmployeeData?.bank_account_number || '',
        emergency_contact_name: fullEmployeeData?.emergency_contact_name || '',
        emergency_contact_phone: fullEmployeeData?.emergency_contact_phone || '',
        notes: fullEmployeeData?.notes || ''
      });

      const { data: employeeSkills } = await supabase
        .from('employee_skills')
        .select('skill_id, proficiency_level, years_of_experience')
        .eq('employee_id', employee.id);

      if (employeeSkills && employeeSkills.length > 0) {
        setSelectedSkills(employeeSkills.map(s => ({
          skill_id: s.skill_id,
          proficiency_level: s.proficiency_level || 'beginner',
          years_of_experience: s.years_of_experience || 0
        })));
      } else {
        setSelectedSkills([]);
      }

      const { data: userProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('employee_id', employee.id)
        .maybeSingle();

      if (userProfile) {
        setEmployeeHasUserAccount(true);

        const { data: deptMemberships } = await supabase
          .from('workplace_department_members')
          .select('department_id')
          .eq('user_id', userProfile.id);

        if (deptMemberships && deptMemberships.length > 0) {
          setSelectedDepartments(deptMemberships.map(d => d.department_id));
        } else {
          setSelectedDepartments([]);
        }

        const { data: channelMemberships } = await supabase
          .from('workplace_channel_members')
          .select('channel_id')
          .eq('user_id', userProfile.id);

        if (channelMemberships && channelMemberships.length > 0) {
          setSelectedChannels(channelMemberships.map(c => c.channel_id));
        } else {
          setSelectedChannels([]);
        }
      } else {
        setEmployeeHasUserAccount(false);
        setSelectedDepartments([]);
        setSelectedChannels([]);
      }
    } catch (error) {
      setSelectedSkills([]);
      setSelectedDepartments([]);
      setSelectedChannels([]);
    }

    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet employé?')) return;

    try {
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchEmployees();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const createUserAccount = async (employee: Employee) => {
    if (!employee.email) {
      alert('Cet employé n\'a pas d\'adresse email. Veuillez d\'abord ajouter une adresse email.');
      return;
    }

    if (!employee.first_name || !employee.last_name) {
      alert('L\'employé doit avoir un prénom et un nom pour créer un compte utilisateur');
      return;
    }

    if (!confirm(`Créer un compte utilisateur pour ${employee.first_name} ${employee.last_name}?\n\nUn email sera envoyé à ${employee.email} avec les informations de connexion.`)) {
      return;
    }

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Erreur: Impossible de récupérer l\'entreprise');
        return;
      }

      if (!user?.id) {
        alert('Erreur: Utilisateur non connecté');
        return;
      }

            
      
      const { data: defaultRole } = await supabase
        .from('roles')
        .select('id')
        .eq('company_id', profileData.company_id)
        .eq('name', 'Employé')
        .maybeSingle();

      
      const payload = {
        email: employee.email,
        first_name: employee.first_name,
        last_name: employee.last_name,
        phone: employee.phone || '',
        company_id: profileData.company_id,
        department_id: employee.department_id || null,
        role_id: defaultRole?.id || null,
        employee_id: employee.id,
        is_active: employee.status === 'active',
        requesting_user_id: user.id
      };

      
      // Vérification des valeurs NULL ou manquantes
                                                            
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-app-user-v3`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify(payload),
        }
      );

            
      const result = await response.json();
      
      if (!response.ok) {
                                                        
        // Afficher tous les détails disponibles
        let errorMessage = result.error || 'Erreur lors de la création du compte';
        if (result.debug_message) {
          errorMessage += `\n\nDétails: ${result.debug_message}`;
        }
        if (result.code) {
          errorMessage += `\n\nCode: ${result.code}`;
        }
        if (result.details) {
          errorMessage += `\n\nDétails techniques: ${result.details}`;
        }
        if (result.hint) {
          errorMessage += `\n\nSuggestion: ${result.hint}`;
        }

        throw new Error(errorMessage);
      }

      // Afficher le mot de passe temporaire si disponible
      if (result.temp_password) {
        alert(`✅ Compte utilisateur créé avec succès pour ${employee.first_name} ${employee.last_name}!\n\n📧 Email: ${employee.email}\n🔑 Mot de passe temporaire: ${result.temp_password}\n\n⚠️ IMPORTANT: Notez ce mot de passe avant de fermer cette fenêtre.\n\n${result.message || 'Un email a été envoyé avec les informations de connexion.'}`);
      } else {
        alert(`Compte utilisateur créé avec succès pour ${employee.first_name} ${employee.last_name}!\n\nUn email a été envoyé à ${employee.email} avec les informations de connexion.`);
      }
      fetchEmployees();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const resetUserPassword = async (employee: Employee) => {
    if (!employee.email) {
      alert('Cet employé n\'a pas d\'adresse email.');
      return;
    }

    const newPassword = prompt(`Entrez un nouveau mot de passe temporaire pour ${employee.first_name} ${employee.last_name}:\n\n(Le mot de passe doit contenir au moins 6 caractères)`);

    if (!newPassword) {
      return;
    }

    if (newPassword.length < 6) {
      alert('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    if (!confirm(`Réinitialiser le mot de passe de ${employee.first_name} ${employee.last_name}?\n\nNouveau mot de passe: ${newPassword}\n\nL'employé devra changer ce mot de passe à sa prochaine connexion.`)) {
      return;
    }

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id')
        .eq('employee_id', employee.id)
        .maybeSingle();

      if (!profileData?.id) {
        alert('Erreur: Impossible de trouver le profil utilisateur');
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-reset-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            user_id: profileData.id,
            new_password: newPassword,
            admin_user_id: user?.id
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de la réinitialisation');
      }

      alert(`Mot de passe réinitialisé avec succès pour ${employee.first_name} ${employee.last_name}!\n\nNouveau mot de passe: ${newPassword}\n\nL'employé devra changer ce mot de passe à sa prochaine connexion.`);
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleResetProfile = async (employee: Employee) => {
    if (!confirm(`Êtes-vous sûr de vouloir réinitialiser le profil de ${employee.first_name} ${employee.last_name}?\n\nCela va:\n- Supprimer le compte auth\n- Conserver la fiche employé\n- L'employé pourra créer un nouveau compte`)) {
      return;
    }

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id')
        .eq('employee_id', employee.id)
        .maybeSingle();

      if (!profileData?.id) {
        alert('Erreur: Impossible de trouver le profil utilisateur');
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-app-user`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            user_id: profileData.id,
            requesting_user_id: user?.id
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de la réinitialisation');
      }

      alert(`Profil réinitialisé avec succès pour ${employee.first_name} ${employee.last_name}!\n\nLe compte auth a été supprimé.\nLa fiche employé a été conservée.\nL'employé peut créer un nouveau compte.`);

      await fetchEmployees();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      employee_number: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      date_of_birth: '',
      gender: 'male',
      address: '',
      city: '',
      postal_code: '',
      country: 'Guinée',
      national_id: '',
      social_security_number: '',
      hire_date: '',
      contract_end_date: '',
      employment_type: 'full_time',
      position: '',
      department_id: null,
      salary: 0,
      emergency_contact_name: '',
      emergency_contact_phone: '',
      notes: ''
    });
    setSelectedSkills([]);
    setSelectedDepartments([]);
    setSelectedChannels([]);
    setEmployeeHasUserAccount(false);
    setSelectedEmployee(null);
    setShowForm(false);
    setIsSubmitting(false);
    setIsCustomEmployeeNumber(false);
  };

  const toggleSkill = (skillId: string) => {
    const existingSkill = selectedSkills.find(s => s.skill_id === skillId);

    if (existingSkill) {
      setSelectedSkills(prev => prev.filter(s => s.skill_id !== skillId));
    } else {
      setPendingSkillId(skillId);
      setSelectedLevel(skillLevels[0]?.code || 'beginner');
      setSelectedYears(0);
      setShowSkillLevelModal(true);
    }
  };

  const confirmAddSkillWithLevel = () => {
    if (!pendingSkillId) return;

    setSelectedSkills(prev => [
      ...prev,
      {
        skill_id: pendingSkillId,
        proficiency_level: selectedLevel,
        years_of_experience: selectedYears
      }
    ]);

    setShowSkillLevelModal(false);
    setPendingSkillId(null);
    setSelectedLevel('beginner');
    setSelectedYears(0);
  };

  const toggleDepartment = (deptId: string) => {
    setSelectedDepartments(prev =>
      prev.includes(deptId)
        ? prev.filter(d => d !== deptId)
        : [...prev, deptId]
    );
  };

  const toggleChannel = (channelId: string) => {
    setSelectedChannels(prev =>
      prev.includes(channelId)
        ? prev.filter(c => c !== channelId)
        : [...prev, channelId]
    );
  };

  const viewDetails = (employee: Employee) => {
    setSelectedEmployee(employee);
    setShowDetails(true);
  };

  const exportToExcel = () => {
    // Préparer les en-têtes CSV
    const headers = [
      'Matricule',
      'Prénom',
      'Nom',
      'Email',
      'Téléphone',
      'Poste',
      'Département',
      'Type de contrat',
      'Statut',
      'Date d\'embauche',
      'Date de naissance',
      'Genre',
      'Adresse',
      'Ville',
      'Code postal',
      'Pays',
      'Numéro d\'identité nationale',
      'Numéro de sécurité sociale',
      'Salaire',
      'Contact d\'urgence',
      'Téléphone d\'urgence',
      'Notes'
    ];

    // Préparer les données
    const rows = filteredEmployees.map(emp => [
      emp.employee_number,
      emp.first_name,
      emp.last_name,
      emp.email,
      emp.phone || '',
      positionLabels[emp.position] || emp.position,
      emp.workplace_departments?.name || '',
      employmentTypeLabels[emp.employment_type] || emp.employment_type,
      emp.status === 'active' ? 'Actif' : emp.status === 'inactive' ? 'Inactif' : 'Suspendu',
      emp.hire_date || '',
      emp.date_of_birth || '',
      emp.gender === 'male' ? 'Masculin' : emp.gender === 'female' ? 'Féminin' : 'Autre',
      emp.address || '',
      emp.city || '',
      emp.postal_code || '',
      emp.country || '',
      emp.national_id || '',
      emp.social_security_number || '',
      emp.salary ? emp.salary.toString() : '',
      emp.emergency_contact_name || '',
      emp.emergency_contact_phone || '',
      emp.notes || ''
    ]);

    // Créer le contenu CSV
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        // Échapper les virgules et guillemets dans les cellules
        const cellStr = String(cell).replace(/"/g, '""');
        return cellStr.includes(',') || cellStr.includes('\n') || cellStr.includes('"')
          ? `"${cellStr}"`
          : cellStr;
      }).join(','))
    ].join('\n');

    // Ajouter le BOM UTF-8 pour Excel
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `employes_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedEmployees = filteredEmployees.slice(startIndex, endIndex);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const activeCount = employees.filter(e => e.status === 'active').length;
  const inactiveCount = employees.filter(e => e.status === 'inactive').length;
  const suspendedCount = employees.filter(e => e.status === 'suspended').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-3xl font-bold text-gray-900">Gestion des Salariés</h3>
          <p className="text-gray-500 mt-1">Gérez et suivez vos employés en temps réel</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={exportToExcel}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            title="Exporter la liste des employés en Excel"
          >
            <FileDown size={20} />
            <span className="font-semibold">Exporter Excel</span>
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            <Plus size={20} />
            <span className="font-semibold">Nouvel Employé</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200 hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-600 text-sm font-medium mb-1">Total Employés</p>
              <p className="text-3xl font-bold text-blue-900">{employees.length}</p>
            </div>
            <div className="w-14 h-14 bg-blue-600 rounded-xl flex items-center justify-center">
              <Users className="text-white" size={28} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200 hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-600 text-sm font-medium mb-1">Actifs</p>
              <p className="text-3xl font-bold text-green-900">{activeCount}</p>
            </div>
            <div className="w-14 h-14 bg-green-600 rounded-xl flex items-center justify-center">
              <UserCheck className="text-white" size={28} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium mb-1">Inactifs</p>
              <p className="text-3xl font-bold text-gray-900">{inactiveCount}</p>
            </div>
            <div className="w-14 h-14 bg-gray-600 rounded-xl flex items-center justify-center">
              <UserMinus className="text-white" size={28} />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 border border-red-200 hover:shadow-lg transition-all duration-200 transform hover:-translate-y-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-600 text-sm font-medium mb-1">Suspendus</p>
              <p className="text-3xl font-bold text-red-900">{suspendedCount}</p>
            </div>
            <div className="w-14 h-14 bg-red-600 rounded-xl flex items-center justify-center">
              <UserX className="text-white" size={28} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher par nom, email, matricule..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-all"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Actif</option>
              <option value="inactive">Inactif</option>
              <option value="suspended">Suspendu</option>
            </select>
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2.5 rounded-lg transition-all ${
                  viewMode === 'grid'
                    ? 'bg-white shadow-sm text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                title="Vue en grille"
              >
                <Grid3x3 size={20} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2.5 rounded-lg transition-all ${
                  viewMode === 'list'
                    ? 'bg-white shadow-sm text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                title="Vue en liste"
              >
                <List size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Employees Grid/List */}
      {paginatedEmployees.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users size={40} className="text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucun employé trouvé</h3>
          <p className="text-gray-500 mb-6">Commencez par ajouter votre premier employé</p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} />
            Ajouter un employé
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {paginatedEmployees.map((employee) => (
            <div
              key={employee.id}
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 hover:border-blue-300 group"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                    <User size={28} className="text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {employee.first_name} {employee.last_name}
                    </h4>
                    <p className="text-sm text-blue-600 font-semibold">
                      {positionLabels[employee.position] || employee.position}
                    </p>
                  </div>
                </div>
                <div className="relative" ref={openDropdownId === employee.id ? dropdownRef : null}>
                  <button
                    onClick={() => setOpenDropdownId(openDropdownId === employee.id ? null : employee.id)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                  >
                    <MoreVertical size={20} />
                  </button>
                  {openDropdownId === employee.id && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-[999]">
                      {!employee.has_user_account && (
                        <button
                          onClick={() => {
                            if (!employee.email) {
                              alert('Cet employé n\'a pas d\'adresse email. Veuillez d\'abord modifier l\'employé pour ajouter une adresse email.');
                              setOpenDropdownId(null);
                              return;
                            }
                            createUserAccount(employee);
                            setOpenDropdownId(null);
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-green-600 hover:bg-green-50 flex items-center gap-2 transition-colors"
                        >
                          <UserPlus size={16} />
                          Créer un compte utilisateur
                        </button>
                      )}
                      {employee.has_user_account && (
                        <>
                          <button
                            onClick={() => {
                              resetUserPassword(employee);
                              setOpenDropdownId(null);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm text-orange-600 hover:bg-orange-50 flex items-center gap-2 transition-colors"
                          >
                            <Key size={16} />
                            Réinitialiser le mot de passe
                          </button>
                          <button
                            onClick={() => {
                              handleResetProfile(employee);
                              setOpenDropdownId(null);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2 transition-colors"
                          >
                            <RefreshCw size={16} />
                            Reset profil
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => {
                          viewDetails(employee);
                          setOpenDropdownId(null);
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2 transition-colors"
                      >
                        <Eye size={16} />
                        Voir les détails
                      </button>
                      <button
                        onClick={() => {
                          handleEdit(employee);
                          setOpenDropdownId(null);
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                      >
                        <Edit size={16} />
                        Modifier
                      </button>
                      <div className="border-t border-gray-100 my-1"></div>
                      <button
                        onClick={() => {
                          handleDelete(employee.id);
                          setOpenDropdownId(null);
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                      >
                        <Trash2 size={16} />
                        Supprimer
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Body */}
              <div className="space-y-3 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail size={16} className="text-gray-400" />
                  <span className="truncate">{employee.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={16} className="text-gray-400" />
                  <span>{employee.phone || 'Non renseigné'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Briefcase size={16} className="text-gray-400" />
                  <span>{employee.workplace_departments?.name || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={16} className="text-gray-400" />
                  <span>{employmentTypeLabels[employee.employment_type] || employee.employment_type}</span>
                </div>
              </div>

              {/* Card Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500">Matricule:</span>
                  <span className="text-sm font-semibold text-gray-900">{employee.employee_number}</span>
                </div>
                <span className={`px-3 py-1.5 text-xs font-bold rounded-full ${
                  employee.status === 'active' ? 'bg-green-100 text-green-700' :
                  employee.status === 'inactive' ? 'bg-gray-100 text-gray-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {employee.status === 'active' ? 'Actif' : employee.status === 'inactive' ? 'Inactif' : 'Suspendu'}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Matricule</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Nom Complet</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Poste</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Département</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Contrat</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedEmployees.map((employee, index) => (
                <tr key={employee.id} className="hover:bg-blue-50 transition-colors duration-150 group">
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">{employee.employee_number}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                        <User size={20} className="text-white" />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">{employee.first_name} {employee.last_name}</div>
                        <div className="text-sm text-gray-500">{employee.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-blue-600 font-semibold">{positionLabels[employee.position] || employee.position}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{employee.workplace_departments?.name || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{employmentTypeLabels[employee.employment_type] || employee.employment_type}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1.5 text-xs font-bold rounded-full ${
                      employee.status === 'active' ? 'bg-green-100 text-green-700' :
                      employee.status === 'inactive' ? 'bg-gray-100 text-gray-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {employee.status === 'active' ? 'Actif' : employee.status === 'inactive' ? 'Inactif' : 'Suspendu'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right relative">
                    <div className="relative inline-block" ref={openDropdownId === employee.id ? dropdownRef : null}>
                      <button
                        onClick={() => setOpenDropdownId(openDropdownId === employee.id ? null : employee.id)}
                        className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
                        title="Actions"
                      >
                        <MoreVertical size={18} />
                      </button>

                      {openDropdownId === employee.id && (
                        <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-200 py-2 z-[999]">
                          {!employee.has_user_account && (
                            <button
                              onClick={() => {
                                if (!employee.email) {
                                  alert('Cet employé n\'a pas d\'adresse email. Veuillez d\'abord modifier l\'employé pour ajouter une adresse email.');
                                  setOpenDropdownId(null);
                                  return;
                                }
                                createUserAccount(employee);
                                setOpenDropdownId(null);
                              }}
                              className="w-full px-4 py-2.5 text-left text-sm text-green-600 hover:bg-green-50 flex items-center gap-2 transition-colors"
                            >
                              <UserPlus size={16} />
                              Créer un compte utilisateur
                            </button>
                          )}
                          {employee.has_user_account && (
                            <>
                              <button
                                onClick={() => {
                                  resetUserPassword(employee);
                                  setOpenDropdownId(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm text-orange-600 hover:bg-orange-50 flex items-center gap-2 transition-colors"
                              >
                                <Key size={16} />
                                Réinitialiser le mot de passe
                              </button>
                              <button
                                onClick={() => {
                                  handleResetProfile(employee);
                                  setOpenDropdownId(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2 transition-colors"
                              >
                                <RefreshCw size={16} />
                                Reset profil
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => {
                              viewDetails(employee);
                              setOpenDropdownId(null);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2 transition-colors"
                          >
                            <Eye size={16} />
                            Voir les détails
                          </button>
                          <button
                            onClick={() => {
                              handleEdit(employee);
                              setOpenDropdownId(null);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                          >
                            <Edit size={16} />
                            Modifier
                          </button>
                          <div className="border-t border-gray-100 my-1"></div>
                          <button
                            onClick={() => {
                              handleDelete(employee.id);
                              setOpenDropdownId(null);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                          >
                            <Trash2 size={16} />
                            Supprimer
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-600 font-medium">
              Affichage de <span className="font-bold text-gray-900">{startIndex + 1}</span> à <span className="font-bold text-gray-900">{Math.min(endIndex, filteredEmployees.length)}</span> sur <span className="font-bold text-gray-900">{filteredEmployees.length}</span> employés
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className={`px-4 py-2 rounded-xl font-medium transition-all ${
                  currentPage === 1
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-md transform hover:-translate-y-0.5'
                }`}
              >
                Précédent
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-10 h-10 rounded-xl font-semibold transition-all ${
                      currentPage === page
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg transform scale-110'
                        : 'text-gray-700 hover:bg-gray-100 hover:shadow-md transform hover:-translate-y-0.5'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`px-4 py-2 rounded-xl font-medium transition-all ${
                  currentPage === totalPages
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-md transform hover:-translate-y-0.5'
                }`}
              >
                Suivant
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200" style={{ backgroundColor: '#2362B0' }}>
              <h2 className="text-2xl font-bold text-white">
                {selectedEmployee ? 'Modifier l\'employé' : 'Nouvel employé'}
              </h2>
              <button
                onClick={resetForm}
                className="p-2 hover:opacity-80 rounded-lg transition-opacity"
              >
                <X size={24} className="text-white" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Matricule (*)
                    </label>
                    {!selectedEmployee && (
                      <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer hover:text-blue-600 transition-colors">
                        <input
                          type="checkbox"
                          checked={isCustomEmployeeNumber}
                          onChange={(e) => {
                            setIsCustomEmployeeNumber(e.target.checked);
                            if (!e.target.checked) {
                              // Si on désactive le mode personnalisé, régénérer le matricule auto
                              generateEmployeeCode();
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Personnaliser</span>
                      </label>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formData.employee_number}
                      onChange={(e) => {
                        if (isCustomEmployeeNumber) {
                          setFormData({ ...formData, employee_number: e.target.value });
                        }
                      }}
                      readOnly={!isCustomEmployeeNumber}
                      disabled={!isCustomEmployeeNumber && !selectedEmployee}
                      className={`w-full px-4 py-2 border rounded-lg ${
                        isCustomEmployeeNumber
                          ? 'border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
                          : 'bg-gray-100 text-gray-600 cursor-not-allowed border-gray-300'
                      }`}
                      placeholder={isCustomEmployeeNumber ? "Saisir le matricule..." : "Généré automatiquement"}
                    />
                    {!isCustomEmployeeNumber && !selectedEmployee && (
                      <button
                        type="button"
                        onClick={() => generateEmployeeCode()}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Régénérer le matricule"
                      >
                        <RefreshCw size={16} />
                      </button>
                    )}
                  </div>
                  {isCustomEmployeeNumber && (
                    <p className="mt-1 text-xs text-gray-500">
                      Saisissez le matricule existant de votre employé
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type de contrat (*)
                  </label>
                  <select
                    required
                    value={formData.employment_type}
                    onChange={(e) => {
                      const newType = e.target.value;
                      // Réinitialiser la date de fin si CDI est sélectionné
                      if (newType === 'full_time') {
                        setFormData({ ...formData, employment_type: newType, contract_end_date: '' });
                      } else {
                        setFormData({ ...formData, employment_type: newType });
                      }
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="full_time">CDI (Temps plein)</option>
                    <option value="part_time">Temps partiel</option>
                    <option value="contract">CDD (Contrat)</option>
                    <option value="internship">Stage</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom (*)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom (*)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de naissance
                  </label>
                  <input
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Genre
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="male">Masculin</option>
                    <option value="female">Féminin</option>
                    <option value="other">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date d'embauche (*)
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.hire_date}
                    onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Afficher Date de fin pour les contrats temporaires */}
                {['part_time', 'contract', 'internship'].includes(formData.employment_type) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date de fin de contrat
                    </label>
                    <input
                      type="date"
                      value={formData.contract_end_date}
                      onChange={(e) => setFormData({ ...formData, contract_end_date: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      min={formData.hire_date}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.employment_type === 'internship' && 'Date de fin du stage'}
                      {formData.employment_type === 'contract' && 'Date de fin du CDD'}
                      {formData.employment_type === 'part_time' && 'Date de fin du contrat à temps partiel'}
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Poste (*)
                  </label>
                  <select
                    required
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Sélectionner un poste</option>
                    <option value="dg">Directeur Général (DG)</option>
                    <option value="rh">Responsable RH</option>
                    <option value="manager">Manager</option>
                    <option value="chef_equipe">Chef d'équipe</option>
                    <option value="comptable">Comptable</option>
                    <option value="commercial">Commercial</option>
                    <option value="vendeur">Vendeur</option>
                    <option value="technicien">Technicien</option>
                    <option value="assistant">Assistant</option>
                    <option value="stagiaire">Stagiaire</option>
                    <option value="developpeur_full_stack">Développeur Full Stack</option>
                    <option value="developpeur_frontend">Développeur Front-end</option>
                    <option value="developpeur_backend">Développeur Back-end</option>
                    <option value="developpeur_mobile">Développeur Mobile</option>
                    <option value="ingenieur_logiciel">Ingénieur Logiciel</option>
                    <option value="developpeur_wordpress">Développeur WordPress</option>
                    <option value="developpeur_api">Développeur API</option>
                    <option value="administrateur_systemes">Administrateur Systèmes</option>
                    <option value="administrateur_reseau">Administrateur Réseau</option>
                    <option value="ingenieur_devops">Ingénieur DevOps</option>
                    <option value="ingenieur_cloud">Ingénieur Cloud</option>
                    <option value="architecte_infrastructure">Architecte Infrastructure</option>
                    <option value="charge_communication">Chargé de Communication</option>
                    <option value="responsable_communication">Responsable Communication</option>
                    <option value="directeur_communication">Directeur de la Communication</option>
                    <option value="community_manager">Community Manager</option>
                    <option value="social_media_manager">Social Media Manager</option>
                    <option value="charge_relations_publiques">Chargé de Relations Publiques</option>
                    <option value="attache_presse">Attaché de Presse</option>
                    <option value="responsable_relations_presse">Responsable Relations Presse</option>
                    <option value="content_manager">Content Manager</option>
                    <option value="redacteur_web">Rédacteur Web</option>
                    <option value="copywriter">Copywriter</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Département
                  </label>
                  <select
                    value={formData.department_id || ''}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value || null })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Sélectionner un département</option>
                    {availableDepartments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                {(companyBusinessType === 'both' || companyBusinessType === 'products') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Boutique assignée (optionnel)
                    </label>
                    <select
                      value={formData.store_id || ''}
                      onChange={(e) => setFormData({ ...formData, store_id: e.target.value || null })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Aucune boutique (accès à toutes)</option>
                      {availableStores.map((store) => (
                        <option key={store.id} value={store.id}>
                          {store.name} {store.city ? `- ${store.city}` : ''}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-gray-500">
                      Si assigné à une boutique, l'employé ne verra que les données de cette boutique sur le PDV
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Salaire
                  </label>
                  <input
                    type="number"
                    value={formData.salary}
                    onChange={(e) => setFormData({ ...formData, salary: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Coins size={20} />
                    Informations de paie
                  </h3>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Numéro CNSS
                  </label>
                  <input
                    type="text"
                    value={formData.cnss_number}
                    onChange={(e) => setFormData({ ...formData, cnss_number: e.target.value })}
                    placeholder="Ex: CNSS123456"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Heures de base / mois
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.base_hours}
                    onChange={(e) => setFormData({ ...formData, base_hours: parseFloat(e.target.value) || 173.33 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Défaut: 173.33 heures</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jours de congé / an
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={formData.leave_entitlement}
                    onChange={(e) => setFormData({ ...formData, leave_entitlement: parseFloat(e.target.value) || 30 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Défaut: 30 jours</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Méthode de paiement
                  </label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="bank_transfer">Virement bancaire</option>
                    <option value="cash">Espèces</option>
                    <option value="check">Chèque</option>
                    <option value="mobile_money">Mobile Money</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom de la banque
                  </label>
                  <input
                    type="text"
                    value={formData.bank_name}
                    onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    placeholder="Ex: BICIGUI, Ecobank, UBA..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Numéro de compte / IBAN / RIB
                  </label>
                  <input
                    type="text"
                    value={formData.bank_account_number}
                    onChange={(e) => setFormData({ ...formData, bank_account_number: e.target.value })}
                    placeholder="Numéro de compte bancaire"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Adresse
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact d'urgence (Nom)
                  </label>
                  <input
                    type="text"
                    value={formData.emergency_contact_name}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact d'urgence (Téléphone)
                  </label>
                  <input
                    type="tel"
                    value={formData.emergency_contact_phone}
                    onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Compétences
                  </label>
                  <div className="border border-gray-300 rounded-lg p-4 bg-white">
                    <div className="flex flex-wrap gap-2 mb-3">
                      {selectedSkills.map((skillData) => {
                        const skill = availableSkills.find(s => s.id === skillData.skill_id);
                        const level = skillLevels.find(l => l.code === skillData.proficiency_level);
                        return (
                          <span
                            key={skillData.skill_id}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
                          >
                            <span>{skill?.name || skillData.skill_id}</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs ${level?.color_class || 'bg-gray-200 text-gray-800'}`}>
                              {level?.label || skillData.proficiency_level}
                            </span>
                            {skillData.years_of_experience > 0 && (
                              <span className="text-xs">({skillData.years_of_experience} an{skillData.years_of_experience > 1 ? 's' : ''})</span>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleSkill(skillData.skill_id)}
                              className="hover:bg-blue-200 rounded-full p-0.5"
                            >
                              <X size={14} />
                            </button>
                          </span>
                        );
                      })}
                      {selectedSkills.length === 0 && (
                        <span className="text-gray-500 text-sm">Aucune compétence sélectionnée</span>
                      )}
                    </div>
                    <div className="border-t border-gray-200 pt-3">
                      <p className="text-xs text-gray-600 mb-2">Sélectionnez les compétences :</p>
                      <div className="flex flex-wrap gap-2">
                        {availableSkills.length === 0 ? (
                          <p className="text-sm text-gray-500 italic">Aucune compétence disponible. Ajoutez des compétences dans RH - Liste compétences.</p>
                        ) : (
                          availableSkills.map((skill) => {
                            const isSelected = selectedSkills.some(s => s.skill_id === skill.id);
                            return (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() => toggleSkill(skill.id)}
                                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                                  isSelected
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                              >
                                {skill.name}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {formData.position !== 'vendeur' && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Départements Workspace
                    </label>
                    {!employeeHasUserAccount && selectedEmployee ? (
                      <div className="border border-yellow-300 bg-yellow-50 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <User size={16} className="text-yellow-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-yellow-900 mb-1">
                              Compte utilisateur requis
                            </p>
                            <p className="text-sm text-yellow-700">
                              Cet employé doit avoir un compte utilisateur pour être assigné à des départements Workspace.
                              Utilisez le bouton "Créer un compte" pour lui créer un compte.
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="border border-gray-300 rounded-lg p-4 bg-white">
                        <div className="flex flex-wrap gap-2 mb-3">
                          {selectedDepartments.map((deptId) => {
                            const dept = availableDepartments.find(d => d.id === deptId);
                            return (
                              <span
                                key={deptId}
                                className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium"
                              >
                                {dept?.name}
                                <button
                                  type="button"
                                  onClick={() => toggleDepartment(deptId)}
                                  className="hover:bg-green-200 rounded-full p-0.5"
                                >
                                  <X size={14} />
                                </button>
                              </span>
                            );
                          })}
                          {selectedDepartments.length === 0 && (
                            <span className="text-gray-500 text-sm">Aucun département sélectionné</span>
                          )}
                        </div>
                        <div className="border-t border-gray-200 pt-3">
                          <p className="text-xs text-gray-600 mb-2">Sélectionnez les départements :</p>
                          <div className="flex flex-wrap gap-2">
                            {availableDepartments.length === 0 ? (
                              <p className="text-sm text-gray-500 italic">Aucun département disponible.</p>
                            ) : (
                              availableDepartments.map((dept) => (
                                <button
                                  key={dept.id}
                                  type="button"
                                  onClick={() => toggleDepartment(dept.id)}
                                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                                    selectedDepartments.includes(dept.id)
                                      ? 'bg-green-600 text-white'
                                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                  }`}
                                >
                                  {dept.name}
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {formData.position !== 'vendeur' && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Canaux Workspace (partagés)
                    </label>
                    {!employeeHasUserAccount && selectedEmployee ? (
                      <div className="border border-yellow-300 bg-yellow-50 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <User size={16} className="text-yellow-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-yellow-900 mb-1">
                              Compte utilisateur requis
                            </p>
                            <p className="text-sm text-yellow-700">
                              Cet employé doit avoir un compte utilisateur pour être assigné à des canaux Workspace.
                              Utilisez le bouton "Créer un compte" pour lui créer un compte.
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="border border-gray-300 rounded-lg p-4 bg-white">
                        <div className="flex flex-wrap gap-2 mb-3">
                          {selectedChannels.map((channelId) => {
                            const channel = availableChannels.find(c => c.id === channelId);
                            return (
                              <span
                                key={channelId}
                                className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
                              >
                                {channel?.name}
                                <button
                                  type="button"
                                  onClick={() => toggleChannel(channelId)}
                                  className="hover:bg-blue-200 rounded-full p-0.5"
                                >
                                  <X size={14} />
                                </button>
                              </span>
                            );
                          })}
                          {selectedChannels.length === 0 && (
                            <span className="text-gray-500 text-sm">Aucun canal sélectionné</span>
                          )}
                        </div>
                        <div className="border-t border-gray-200 pt-3">
                          <p className="text-xs text-gray-600 mb-2">Sélectionnez les canaux partagés :</p>
                          <div className="flex flex-wrap gap-2">
                            {availableChannels.length === 0 ? (
                              <p className="text-sm text-gray-500 italic">Aucun canal disponible.</p>
                            ) : (
                              availableChannels.map((channel) => (
                                <button
                                  key={channel.id}
                                  type="button"
                                  onClick={() => toggleChannel(channel.id)}
                                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                                    selectedChannels.includes(channel.id)
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                  }`}
                                >
                                  {channel.name}
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isSubmitting}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 size={20} className="animate-spin" />}
                  {isSubmitting
                    ? (selectedEmployee ? 'Modification en cours...' : 'Création en cours...')
                    : (selectedEmployee ? 'Mettre à jour' : 'Créer')
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetails && selectedEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col" style={{ background: 'linear-gradient(to bottom, #2362B0, white)' }}>
            <div className="flex items-center justify-between p-6 border-b border-white border-opacity-30">
              <h2 className="text-2xl font-bold text-white">Fiche employé</h2>
              <button
                onClick={() => setShowDetails(false)}
                className="p-2 hover:opacity-80 rounded-lg transition-opacity"
              >
                <X size={24} className="text-white" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 bg-white bg-opacity-20 rounded-full flex items-center justify-center backdrop-blur-sm">
                    <User size={40} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">
                      {selectedEmployee.first_name} {selectedEmployee.last_name}
                    </h3>
                    <p className="text-white text-opacity-90">{positionLabels[selectedEmployee.position] || selectedEmployee.position}</p>
                    <p className="text-sm text-white text-opacity-80">Matricule: {selectedEmployee.employee_number}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-white text-opacity-70">Email</p>
                    <p className="font-medium text-white">{selectedEmployee.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white text-opacity-70">Téléphone</p>
                    <p className="font-medium text-white">{selectedEmployee.phone || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white text-opacity-70">Département</p>
                    <p className="font-medium text-white">{selectedEmployee.workplace_departments?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white text-opacity-70">Type de contrat</p>
                    <p className="font-medium text-white">{employmentTypeLabels[selectedEmployee.employment_type] || selectedEmployee.employment_type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-white text-opacity-70">Date d'embauche</p>
                    <p className="font-medium text-white">
                      {new Date(selectedEmployee.hire_date).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  {selectedEmployee.contract_end_date && ['part_time', 'contract', 'internship'].includes(selectedEmployee.employment_type) && (
                    <div>
                      <p className="text-sm text-white text-opacity-70">Date de fin de contrat</p>
                      <p className="font-medium text-white">
                        {new Date(selectedEmployee.contract_end_date).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-white text-opacity-70">Statut</p>
                    <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${
                      selectedEmployee.status === 'active' ? 'bg-green-100 text-green-800' :
                      selectedEmployee.status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {selectedEmployee.status === 'active' ? 'Actif' : selectedEmployee.status === 'inactive' ? 'Inactif' : 'Suspendu'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-white border-opacity-30 p-6 flex justify-center">
                <button
                  onClick={() => setShowDetails(false)}
                  className="px-8 py-2.5 text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#2362B0' }}
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSkillLevelModal && pendingSkillId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Niveau de compétence</h3>
            <p className="text-sm text-gray-600 mb-4">
              Sélectionnez le niveau pour : <strong>{availableSkills.find(s => s.id === pendingSkillId)?.name}</strong>
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Niveau (*)
                </label>
                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {skillLevels.map(level => (
                    <option key={level.id} value={level.code}>{level.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Années d'expérience
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={selectedYears}
                  onChange={(e) => setSelectedYears(parseFloat(e.target.value) || 0)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: 2.5"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={confirmAddSkillWithLevel}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                Ajouter
              </button>
              <button
                onClick={() => {
                  setShowSkillLevelModal(false);
                  setPendingSkillId(null);
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}