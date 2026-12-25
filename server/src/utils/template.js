/**
 * Compiles a WhatsApp message template with dynamic variables:
 * - {customer_name}
 * - {balance}
 * - {company_name}
 * - {date}
 */
export const compileTemplate = (template, variables = {}) => {
  if (!template) return '';

  const {
    customer_name = '',
    balance = '0',
    company_name = 'مؤسسة التجارة والخدمات',
    date = new Date().toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  } = variables;

  let result = template
    .replace(/\{customer_name\}/g, customer_name)
    .replace(/\{balance\}/g, typeof balance === 'number' ? balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : balance)
    .replace(/\{company_name\}/g, company_name)
    .replace(/\{date\}/g, date);

  return result;
};

export default compileTemplate;
