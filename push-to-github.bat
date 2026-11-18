@echo off
echo ===================================================
echo Jaya Dental Clinic - Push Repository to GitHub
echo ===================================================
echo.
echo Checking GitHub CLI login status...
gh auth status >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] Logged in with GitHub CLI.
    echo Creating repository on your GitHub and pushing...
    gh repo create jaya-dental-clinic --public --source=. --remote=origin --push
    echo.
    echo [SUCCESS] Repository created and pushed to GitHub!
) else (
    echo [INFO] You are not currently logged in to GitHub CLI.
    echo.
    echo Option 1: Login with GitHub CLI by typing:
    echo     gh auth login
    echo   Then rerun this script.
    echo.
    echo Option 2: Push using standard Git with your existing GitHub repository URL:
    echo     git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
    echo     git branch -M main
    echo     git push -u origin main
)
echo.
pause
