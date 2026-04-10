#include "MainMenuGameMode.h"

#include "LoginWidget.h"
#include "RegisterWidget.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"

AMainMenuGameMode::AMainMenuGameMode()
	: LoginWidgetInstance(nullptr)
	, RegisterWidgetInstance(nullptr)
{
}

void AMainMenuGameMode::InitGame(const FString& MapName, const FString& Options, FString& ErrorMessage)
{
	Super::InitGame(MapName, Options, ErrorMessage);

	bIsMainMenu = MapName.Contains(TEXT("MainMenu"));

	if (bIsMainMenu)
	{
		DefaultPawnClass = nullptr;
	}
	else
	{
		DefaultPawnClass = LoadClass<APawn>(nullptr,
			TEXT("/Game/ThirdPerson/Blueprints/BP_ThirdPersonCharacter.BP_ThirdPersonCharacter_C"));
	}
}

void AMainMenuGameMode::BeginPlay()
{
	Super::BeginPlay();

	APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0);
	if (!PC) return;

	if (!bIsMainMenu)
	{
		PC->SetInputMode(FInputModeGameOnly());
		PC->bShowMouseCursor = false;
		return;
	}

	LoginWidgetInstance = CreateWidget<ULoginWidget>(PC);
	if (LoginWidgetInstance)
	{
		LoginWidgetInstance->AddToViewport();
		LoginWidgetInstance->OnSwitchToRegister.AddDynamic(
			this, &AMainMenuGameMode::ShowRegister);
	}

	RegisterWidgetInstance = CreateWidget<URegisterWidget>(PC);
	if (RegisterWidgetInstance)
	{
		RegisterWidgetInstance->AddToViewport();
		RegisterWidgetInstance->SetVisibility(ESlateVisibility::Collapsed);
		RegisterWidgetInstance->OnSwitchToLogin.AddDynamic(
			this, &AMainMenuGameMode::ShowLogin);
	}

	PC->SetInputMode(FInputModeUIOnly());
	PC->bShowMouseCursor = true;
}

void AMainMenuGameMode::ShowLogin()
{
	if (RegisterWidgetInstance)
		RegisterWidgetInstance->SetVisibility(ESlateVisibility::Collapsed);
	if (LoginWidgetInstance)
		LoginWidgetInstance->SetVisibility(ESlateVisibility::Visible);
}

void AMainMenuGameMode::ShowRegister()
{
	if (LoginWidgetInstance)
		LoginWidgetInstance->SetVisibility(ESlateVisibility::Collapsed);
	if (RegisterWidgetInstance)
		RegisterWidgetInstance->SetVisibility(ESlateVisibility::Visible);
}
