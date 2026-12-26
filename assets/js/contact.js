const emailButton = document.querySelector('.email-button');
const encodedEmail = 'am9zaHVhQHJhenV1dS5kZQ==';

// To change this address, run: printf '%s' 'new-address@example.com' | base64 -w0
emailButton?.addEventListener('click', () => {
    window.location.href = `mailto:${atob(encodedEmail)}`;
});