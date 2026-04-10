#pragma once

#include "CoreMinimal.h"
#include "Blueprint/UserWidget.h"
#include "LoginWidget.generated.h"

class UEditableTextBox;
class UButton;
class UTextBlock;

DECLARE_DYNAMIC_MULTICAST_DELEGATE(FOnSwitchToRegister);

UCLASS()
class GRAD_API ULoginWidget : public UUserWidget
{
	GENERATED_BODY()

public:
	virtual bool Initialize() override;
	virtual void NativeConstruct() override;

	FOnSwitchToRegister OnSwitchToRegister;

private:
	UPROPERTY()
	UEditableTextBox* UsernameBox;

	UPROPERTY()
	UEditableTextBox* PasswordBox;

	UPROPERTY()
	UButton* LoginButton;

	UPROPERTY()
	UButton* GoToRegisterButton;

	UPROPERTY()
	UTextBlock* StatusText;

	UFUNCTION()
	void OnLoginClicked();

	UFUNCTION()
	void OnGoToRegisterClicked();

	void SetStatus(const FString& Message, const FColor& Color);
};
