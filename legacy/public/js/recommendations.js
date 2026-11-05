// Basic placeholder behavior until saved recommendations are connected to Firebase.
document.querySelectorAll('.save-opportunity').forEach((button) => {
  button.addEventListener('click', () => {
    button.textContent = button.textContent === 'Saved' ? 'Save opportunity' : 'Saved';
    button.classList.toggle('is-saved');
  });
});
