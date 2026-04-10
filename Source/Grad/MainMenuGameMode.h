#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "MainMenuGameMode.generated.h"

class ULoginWidget;
class URegisterWidget;

UCLASS()
class GRAD_API AMainMenuGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	AMainMenuGameMode();

	virtual void InitGame(const FString& MapName, const FString& Options, FString& ErrorMessage) override;

protected:
	virtual void BeginPlay() override;

private:
	bool bIsMainMenu = false;

	UPROPERTY()
	ULoginWidget* LoginWidgetInstance;

	UPROPERTY()
	URegisterWidget* RegisterWidgetInstance;

	UFUNCTION()
	void ShowLogin();

	UFUNCTION()
	void ShowRegister();
};
